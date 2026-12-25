package com.novapixelstudio.app;

import android.Manifest;
import android.annotation.TargetApi;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;

/**
 * Native Capacitor plugin that saves resized/converted images (JPG, JPEG, PNG, WEBP)
 * directly into the Android shared Pictures/NOVA PIXEL STUDIO folder via MediaStore
 * so they immediately appear in Google Photos and Android Gallery apps.
 *
 * Scoped Storage safe:
 *  - Android 10+ (API 29+): Uses MediaStore.RELATIVE_PATH + IS_PENDING. Zero storage permissions required.
 *  - Android 8-9 (API 26-28): Requests WRITE_EXTERNAL_STORAGE (maxSdkVersion=28) and runs MediaScannerConnection.
 */
@CapacitorPlugin(
    name = "GallerySaver",
    permissions = {
        @Permission(
            alias = "storage",
            strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE }
        )
    }
)
public class GallerySaverPlugin extends Plugin {

    private static final String ALBUM_NAME = "NOVA PIXEL STUDIO";
    private static final String STORAGE_ALIAS = "storage";
    private static final int COPY_BUFFER_SIZE = 16 * 1024;
    private static final int MAX_DUPLICATE_ATTEMPTS = 999;

    private final ExecutorService ioExecutor = Executors.newSingleThreadExecutor();
    private final Map<String, PendingUpload> pendingUploads = new ConcurrentHashMap<>();

    private static final class PendingUpload {
        final File tempFile;
        final String filename;
        final String mimeType;
        long bytesReceived;

        PendingUpload(File tempFile, String filename, String mimeType) {
            this.tempFile = tempFile;
            this.filename = filename;
            this.mimeType = mimeType;
            this.bytesReceived = 0L;
        }
    }

    private static final class SavedImageInfo {
        final Uri uri;
        final String filename;
        final String mimeType;
        final String relativePath;
        final long bytesWritten;

        SavedImageInfo(Uri uri, String filename, String mimeType, String relativePath, long bytesWritten) {
            this.uri = uri;
            this.filename = filename;
            this.mimeType = mimeType;
            this.relativePath = relativePath;
            this.bytesWritten = bytesWritten;
        }

        JSObject toJSObject() {
            JSObject ret = new JSObject();
            ret.put("saved", true);
            ret.put("uri", uri.toString());
            ret.put("filename", filename);
            ret.put("mimeType", mimeType);
            ret.put("relativePath", relativePath);
            ret.put("bytesWritten", bytesWritten);
            return ret;
        }
    }

    /**
     * Direct single-call save for smaller images.
     */
    @PluginMethod
    public void saveImageToGallery(PluginCall call) {
        String base64Data = call.getString("base64");
        String rawFilename = call.getString("filename");
        String rawMimeType = call.getString("mimeType");

        if (base64Data == null || base64Data.trim().isEmpty()) {
            call.reject("Image data is empty.");
            return;
        }

        String normalizedMime = normalizeMimeType(rawMimeType, rawFilename);
        if (normalizedMime == null) {
            call.reject("Unsupported image format. Supported formats are JPG, JPEG, PNG, and WEBP.");
            return;
        }

        String safeFilename = ensureSafeFilename(rawFilename, normalizedMime);

        if (needsLegacyStoragePermission()) {
            requestPermissionForAlias(STORAGE_ALIAS, call, "handleDirectSavePermission");
            return;
        }

        final String cleanedBase64 = stripDataUrlPrefix(base64Data);
        executeIo(call, () -> {
            byte[] decoded;
            try {
                decoded = Base64.decode(cleanedBase64, Base64.DEFAULT);
            } catch (IllegalArgumentException e) {
                call.reject("Failed to decode image data.", e);
                return;
            }
            if (decoded == null || decoded.length == 0) {
                call.reject("Decoded image data is empty.");
                return;
            }

            File tempFile = null;
            try {
                tempFile = createTempFile();
                try (OutputStream out = new BufferedOutputStream(new FileOutputStream(tempFile))) {
                    out.write(decoded);
                    out.flush();
                }
                SavedImageInfo info = persistTempFileToGallery(tempFile, safeFilename, normalizedMime);
                call.resolve(info.toJSObject());
            } catch (Exception e) {
                call.reject("Failed to save photo to Gallery: " + safeErrorMessage(e), e);
            } finally {
                deleteQuietly(tempFile);
            }
        });
    }

    /**
     * Starts a chunked save session so large high-resolution PNG/WEBP exports
     * never exceed Android WebView bridge memory limits.
     */
    @PluginMethod
    public void beginGallerySave(PluginCall call) {
        String rawFilename = call.getString("filename");
        String rawMimeType = call.getString("mimeType");

        String normalizedMime = normalizeMimeType(rawMimeType, rawFilename);
        if (normalizedMime == null) {
            call.reject("Unsupported image format. Supported formats are JPG, JPEG, PNG, and WEBP.");
            return;
        }

        String safeFilename = ensureSafeFilename(rawFilename, normalizedMime);
        try {
            File tempFile = createTempFile();
            String uploadId = UUID.randomUUID().toString();
            pendingUploads.put(uploadId, new PendingUpload(tempFile, safeFilename, normalizedMime));

            JSObject ret = new JSObject();
            ret.put("uploadId", uploadId);
            ret.put("filename", safeFilename);
            ret.put("mimeType", normalizedMime);
            call.resolve(ret);
        } catch (IOException e) {
            call.reject("Failed to prepare temporary image file: " + safeErrorMessage(e), e);
        }
    }

    /**
     * Appends one base64-encoded chunk to an open save session.
     */
    @PluginMethod
    public void appendGalleryChunk(PluginCall call) {
        String uploadId = call.getString("uploadId");
        String base64Chunk = call.getString("chunk");

        if (uploadId == null || !pendingUploads.containsKey(uploadId)) {
            call.reject("Gallery save session not found or expired.");
            return;
        }
        if (base64Chunk == null || base64Chunk.isEmpty()) {
            call.reject("Image chunk is empty.");
            return;
        }

        PendingUpload session = pendingUploads.get(uploadId);
        if (session == null) {
            call.reject("Gallery save session not found.");
            return;
        }

        executeIo(call, () -> {
            byte[] decoded;
            try {
                decoded = Base64.decode(base64Chunk, Base64.DEFAULT);
            } catch (IllegalArgumentException e) {
                cancelSession(uploadId);
                call.reject("Failed to decode image chunk.", e);
                return;
            }
            if (decoded == null || decoded.length == 0) {
                call.reject("Decoded image chunk is empty.");
                return;
            }
            try (OutputStream out = new BufferedOutputStream(new FileOutputStream(session.tempFile, true))) {
                out.write(decoded);
                out.flush();
                session.bytesReceived += decoded.length;
                JSObject ret = new JSObject();
                ret.put("bytesReceived", session.bytesReceived);
                call.resolve(ret);
            } catch (IOException e) {
                cancelSession(uploadId);
                call.reject("Failed to write temporary image data: " + safeErrorMessage(e), e);
            }
        });
    }

    /**
     * Finalizes a chunked save session by writing the completed file into MediaStore.
     */
    @PluginMethod
    public void finishGallerySave(PluginCall call) {
        String uploadId = call.getString("uploadId");
        if (uploadId == null || !pendingUploads.containsKey(uploadId)) {
            call.reject("Gallery save session not found or expired.");
            return;
        }

        if (needsLegacyStoragePermission()) {
            requestPermissionForAlias(STORAGE_ALIAS, call, "handleFinishSavePermission");
            return;
        }

        finalizeUploadSession(uploadId, call);
    }

    /**
     * Aborts a chunked save session and cleans up its temp file.
     */
    @PluginMethod
    public void cancelGallerySave(PluginCall call) {
        String uploadId = call.getString("uploadId");
        if (uploadId != null) {
            cancelSession(uploadId);
        }
        JSObject ret = new JSObject();
        ret.put("cancelled", true);
        call.resolve(ret);
    }

    @PermissionCallback
    private void handleDirectSavePermission(PluginCall call) {
        if (getPermissionState(STORAGE_ALIAS) != PermissionState.GRANTED) {
            call.reject("Storage permission is required to save photos to the Gallery on Android 9 and earlier.");
            return;
        }
        saveImageToGallery(call);
    }

    @PermissionCallback
    private void handleFinishSavePermission(PluginCall call) {
        String uploadId = call.getString("uploadId");
        if (getPermissionState(STORAGE_ALIAS) != PermissionState.GRANTED) {
            if (uploadId != null) {
                cancelSession(uploadId);
            }
            call.reject("Storage permission is required to save photos to the Gallery on Android 9 and earlier.");
            return;
        }
        if (uploadId == null || !pendingUploads.containsKey(uploadId)) {
            call.reject("Gallery save session expired while waiting for permission.");
            return;
        }
        finalizeUploadSession(uploadId, call);
    }

    private void finalizeUploadSession(String uploadId, PluginCall call) {
        PendingUpload session = pendingUploads.remove(uploadId);
        if (session == null) {
            call.reject("Gallery save session not found.");
            return;
        }

        executeIo(call, () -> {
            try {
                if (!session.tempFile.exists() || session.tempFile.length() == 0L) {
                    call.reject("No image bytes were received to save.");
                    return;
                }
                SavedImageInfo info = persistTempFileToGallery(
                    session.tempFile,
                    session.filename,
                    session.mimeType
                );
                call.resolve(info.toJSObject());
            } catch (Exception e) {
                call.reject("Failed to save photo to Gallery: " + safeErrorMessage(e), e);
            } finally {
                deleteQuietly(session.tempFile);
            }
        });
    }

    private SavedImageInfo persistTempFileToGallery(File tempFile, String filename, String mimeType)
        throws IOException {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            return saveWithMediaStoreScoped(tempFile, filename, mimeType);
        }
        return saveWithLegacyPicturesDir(tempFile, filename, mimeType);
    }

    /**
     * Android 10+ (API 29+): Saves atomically via MediaStore with RELATIVE_PATH and IS_PENDING.
     */
    @TargetApi(Build.VERSION_CODES.Q)
    private SavedImageInfo saveWithMediaStoreScoped(File tempFile, String requestedName, String mimeType)
        throws IOException {
        Context appContext = getContext().getApplicationContext();
        ContentResolver resolver = appContext.getContentResolver();
        String relativePath = Environment.DIRECTORY_PICTURES + File.separator + ALBUM_NAME;
        String uniqueName = resolveUniqueMediaStoreName(resolver, requestedName, relativePath);

        long nowMs = System.currentTimeMillis();
        long nowSec = nowMs / 1000L;

        ContentValues values = new ContentValues();
        values.put(MediaStore.Images.Media.DISPLAY_NAME, uniqueName);
        values.put(MediaStore.Images.Media.MIME_TYPE, mimeType);
        values.put(MediaStore.Images.Media.RELATIVE_PATH, relativePath);
        values.put(MediaStore.Images.Media.DATE_ADDED, nowSec);
        values.put(MediaStore.Images.Media.DATE_MODIFIED, nowSec);
        values.put(MediaStore.Images.Media.DATE_TAKEN, nowMs);
        values.put(MediaStore.Images.Media.IS_PENDING, 1);

        Uri collection = MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        Uri itemUri = resolver.insert(collection, values);
        if (itemUri == null) {
            throw new IOException("MediaStore failed to allocate a new image entry.");
        }

        long bytesWritten = 0L;
        boolean finalized = false;
        try {
            try (
                InputStream in = new FileInputStream(tempFile);
                OutputStream out = resolver.openOutputStream(itemUri, "w")
            ) {
                if (out == null) {
                    throw new IOException("MediaStore failed to open output stream for image.");
                }
                byte[] buffer = new byte[COPY_BUFFER_SIZE];
                int read;
                while ((read = in.read(buffer)) != -1) {
                    out.write(buffer, 0, read);
                    bytesWritten += read;
                }
                out.flush();
            }

            if (bytesWritten <= 0L) {
                throw new IOException("Saved image file is empty.");
            }

            ContentValues ready = new ContentValues();
            ready.put(MediaStore.Images.Media.IS_PENDING, 0);
            ready.put(MediaStore.Images.Media.SIZE, bytesWritten);
            ready.put(MediaStore.Images.Media.DATE_MODIFIED, System.currentTimeMillis() / 1000L);

            int updated = resolver.update(itemUri, ready, null, null);
            if (updated <= 0) {
                throw new IOException("MediaStore failed to publish the saved image to Gallery.");
            }
            finalized = true;

            return new SavedImageInfo(itemUri, uniqueName, mimeType, relativePath, bytesWritten);
        } finally {
            if (!finalized) {
                try {
                    resolver.delete(itemUri, null, null);
                } catch (Exception ignored) {
                    // Best-effort cleanup of incomplete MediaStore row
                }
            }
        }
    }

    /**
     * Android 8-9 (API 26-28): Writes into shared Pictures/NOVA PIXEL STUDIO and invokes MediaScanner.
     */
    private SavedImageInfo saveWithLegacyPicturesDir(File tempFile, String requestedName, String mimeType)
        throws IOException {
        File picturesDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES);
        File albumDir = new File(picturesDir, ALBUM_NAME);
        if (!albumDir.exists() && !albumDir.mkdirs()) {
            throw new IOException("Could not create Pictures/" + ALBUM_NAME + " directory.");
        }

        File targetFile = resolveUniqueFile(albumDir, requestedName);
        long bytesWritten = 0L;
        boolean written = false;

        try (
            InputStream in = new FileInputStream(tempFile);
            FileOutputStream fos = new FileOutputStream(targetFile)
        ) {
            byte[] buffer = new byte[COPY_BUFFER_SIZE];
            int read;
            while ((read = in.read(buffer)) != -1) {
                fos.write(buffer, 0, read);
                bytesWritten += read;
            }
            fos.flush();
            fos.getFD().sync();
            written = true;
        } finally {
            if (!written) {
                deleteQuietly(targetFile);
            }
        }

        if (bytesWritten <= 0L) {
            deleteQuietly(targetFile);
            throw new IOException("Saved image file is empty.");
        }

        Uri scannedUri = scanFileBlocking(targetFile.getAbsolutePath(), mimeType);
        Uri finalUri = scannedUri != null ? scannedUri : Uri.fromFile(targetFile);
        String relativePath = Environment.DIRECTORY_PICTURES + File.separator + ALBUM_NAME;
        return new SavedImageInfo(finalUri, targetFile.getName(), mimeType, relativePath, bytesWritten);
    }

    private Uri scanFileBlocking(String absolutePath, String mimeType) {
        final Uri[] result = new Uri[1];
        final CountDownLatch latch = new CountDownLatch(1);
        MediaScannerConnection.scanFile(
            getContext(),
            new String[] { absolutePath },
            new String[] { mimeType },
            (path, uri) -> {
                result[0] = uri;
                latch.countDown();
            }
        );
        try {
            latch.await(5, TimeUnit.SECONDS);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
        return result[0];
    }

    private String resolveUniqueMediaStoreName(
        ContentResolver resolver,
        String requestedName,
        String relativePath
    ) {
        if (!mediaStoreNameExists(resolver, requestedName, relativePath)) {
            return requestedName;
        }

        int dot = requestedName.lastIndexOf('.');
        String base = dot > 0 ? requestedName.substring(0, dot) : requestedName;
        String ext = dot > 0 ? requestedName.substring(dot) : "";

        for (int i = 1; i <= MAX_DUPLICATE_ATTEMPTS; i++) {
            String candidate = base + "-" + i + ext;
            if (!mediaStoreNameExists(resolver, candidate, relativePath)) {
                return candidate;
            }
        }

        return base + "-" + System.currentTimeMillis() + ext;
    }

    @TargetApi(Build.VERSION_CODES.Q)
    private boolean mediaStoreNameExists(
        ContentResolver resolver,
        String displayName,
        String relativePath
    ) {
        String withSlash = relativePath.endsWith("/") ? relativePath : relativePath + "/";
        String withoutSlash = relativePath.endsWith("/")
            ? relativePath.substring(0, relativePath.length() - 1)
            : relativePath;

        String[] projection = new String[] { MediaStore.Images.Media._ID };
        String selection = MediaStore.Images.Media.DISPLAY_NAME + " = ? AND ("
            + MediaStore.Images.Media.RELATIVE_PATH + " = ? OR "
            + MediaStore.Images.Media.RELATIVE_PATH + " = ?)";
        String[] selectionArgs = new String[] { displayName, withSlash, withoutSlash };

        Uri collection = MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        try (Cursor cursor = resolver.query(collection, projection, selection, selectionArgs, null)) {
            return cursor != null && cursor.moveToFirst();
        } catch (Exception ignored) {
            return false;
        }
    }

    private File resolveUniqueFile(File directory, String requestedName) {
        File candidate = new File(directory, requestedName);
        if (!candidate.exists()) {
            return candidate;
        }

        int dot = requestedName.lastIndexOf('.');
        String base = dot > 0 ? requestedName.substring(0, dot) : requestedName;
        String ext = dot > 0 ? requestedName.substring(dot) : "";

        for (int i = 1; i <= MAX_DUPLICATE_ATTEMPTS; i++) {
            File numbered = new File(directory, base + "-" + i + ext);
            if (!numbered.exists()) {
                return numbered;
            }
        }

        return new File(directory, base + "-" + System.currentTimeMillis() + ext);
    }

    private boolean needsLegacyStoragePermission() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.Q
            && getPermissionState(STORAGE_ALIAS) != PermissionState.GRANTED;
    }

    private File createTempFile() throws IOException {
        File dir = new File(getContext().getCacheDir(), "gallery_save_tmp");
        if (!dir.exists() && !dir.mkdirs()) {
            throw new IOException("Could not create temporary cache directory.");
        }
        return File.createTempFile("nps_", ".img", dir);
    }

    private void cancelSession(String uploadId) {
        PendingUpload removed = pendingUploads.remove(uploadId);
        if (removed != null) {
            deleteQuietly(removed.tempFile);
        }
    }

    private static void deleteQuietly(File file) {
        if (file != null && file.exists()) {
            //noinspection ResultOfMethodCallIgnored
            file.delete();
        }
    }

    private static String stripDataUrlPrefix(String input) {
        int comma = input.indexOf(',');
        if (comma >= 0 && input.substring(0, Math.min(comma, 64)).startsWith("data:")) {
            return input.substring(comma + 1);
        }
        return input;
    }

    private static String normalizeMimeType(String rawMimeType, String rawFilename) {
        String mime = rawMimeType != null ? rawMimeType.trim().toLowerCase(Locale.ROOT) : "";
        if ("image/jpg".equals(mime) || "image/jpeg".equals(mime)) {
            return "image/jpeg";
        }
        if ("image/png".equals(mime)) {
            return "image/png";
        }
        if ("image/webp".equals(mime)) {
            return "image/webp";
        }

        if (rawFilename != null) {
            String lower = rawFilename.trim().toLowerCase(Locale.ROOT);
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
                return "image/jpeg";
            }
            if (lower.endsWith(".png")) {
                return "image/png";
            }
            if (lower.endsWith(".webp")) {
                return "image/webp";
            }
        }
        return null;
    }

    private static String ensureSafeFilename(String rawFilename, String normalizedMime) {
        String fallbackExt = extensionForMime(normalizedMime);
        String name = rawFilename != null ? rawFilename.trim() : "";

        // Strip any directory components
        int slash = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
        if (slash >= 0) {
            name = name.substring(slash + 1);
        }

        // Replace illegal filesystem characters
        name = name.replaceAll("[<>:\"/\\\\|?*\\x00-\\x1F]", "_");
        name = name.replace("..", "_").replaceAll("\\s+", "-").replaceAll("-+", "-").trim();

        while (name.startsWith(".")) {
            name = name.substring(1);
        }

        int dot = name.lastIndexOf('.');
        String base = dot > 0 ? name.substring(0, dot) : name;
        String currentExt = dot > 0 ? name.substring(dot + 1).toLowerCase(Locale.ROOT) : "";

        if (base.isEmpty()) {
            base = "nova-pixel-" + System.currentTimeMillis();
        }

        String finalExt = fallbackExt;
        if ("image/jpeg".equals(normalizedMime) && ("jpg".equals(currentExt) || "jpeg".equals(currentExt))) {
            finalExt = currentExt;
        } else if ("image/png".equals(normalizedMime) && "png".equals(currentExt)) {
            finalExt = "png";
        } else if ("image/webp".equals(normalizedMime) && "webp".equals(currentExt)) {
            finalExt = "webp";
        }

        if (base.length() > 100) {
            base = base.substring(0, 100);
        }

        return base + "." + finalExt;
    }

    private static String extensionForMime(String mimeType) {
        if ("image/png".equals(mimeType)) {
            return "png";
        }
        if ("image/webp".equals(mimeType)) {
            return "webp";
        }
        return "jpg";
    }

    private static String safeErrorMessage(Exception e) {
        String msg = e.getMessage();
        return (msg != null && !msg.trim().isEmpty()) ? msg : e.getClass().getSimpleName();
    }

    private void executeIo(PluginCall call, Runnable task) {
        try {
            ioExecutor.execute(task);
        } catch (RejectedExecutionException e) {
            call.reject("Gallery save was interrupted because the screen closed. Please try again.", e);
        }
    }

    @Override
    protected void handleOnDestroy() {
        for (String id : pendingUploads.keySet()) {
            cancelSession(id);
        }
        ioExecutor.shutdownNow();
        super.handleOnDestroy();
    }
}
