import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'android');
const srcPluginPath = path.join(rootDir, 'android-native', 'GallerySaverPlugin.java');
const pkgPath = path.join('com', 'novapixelstudio', 'app');
const javaDir = path.join(androidDir, 'app', 'src', 'main', 'java', pkgPath);
const destPluginPath = path.join(javaDir, 'GallerySaverPlugin.java');
const mainActivityPath = path.join(javaDir, 'MainActivity.java');
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');

if (!fs.existsSync(androidDir)) {
  console.error('Error: android/ directory not found. Run "npx cap add android" first.');
  process.exit(1);
}

if (!fs.existsSync(srcPluginPath)) {
  console.error(`Error: Missing native plugin source at ${srcPluginPath}`);
  process.exit(1);
}

// 1. Copy GallerySaverPlugin.java into the Capacitor Android app package
fs.mkdirSync(javaDir, { recursive: true });
fs.copyFileSync(srcPluginPath, destPluginPath);
console.log(`Copied GallerySaverPlugin.java -> ${path.relative(rootDir, destPluginPath)}`);

// 2. Patch MainActivity.java idempotently to register GallerySaverPlugin before super.onCreate
if (!fs.existsSync(mainActivityPath)) {
  console.error(`Error: MainActivity.java not found at ${mainActivityPath}`);
  process.exit(1);
}

let mainActivity = fs.readFileSync(mainActivityPath, 'utf8');

if (!mainActivity.includes('import android.os.Bundle;')) {
  mainActivity = mainActivity.replace(
    /package\s+com\.novapixelstudio\.app;\s*/,
    'package com.novapixelstudio.app;\n\nimport android.os.Bundle;\n'
  );
}

if (!mainActivity.includes('registerPlugin(GallerySaverPlugin.class)')) {
  const onCreateSnippet = [
    'public class MainActivity extends BridgeActivity {',
    '    @Override',
    '    public void onCreate(Bundle savedInstanceState) {',
    '        registerPlugin(GallerySaverPlugin.class);',
    '        super.onCreate(savedInstanceState);',
    '    }',
  ].join('\n');

  if (/public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{\s*\}/.test(mainActivity)) {
    mainActivity = mainActivity.replace(
      /public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{\s*\}/,
      `${onCreateSnippet}\n}`
    );
  } else if (/public\s+void\s+onCreate\s*\(\s*Bundle\s+\w+\s*\)\s*\{/.test(mainActivity)) {
    mainActivity = mainActivity.replace(
      /(super\.onCreate\s*\([^)]*\)\s*;)/,
      'registerPlugin(GallerySaverPlugin.class);\n        $1'
    );
  } else if (/public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{/.test(mainActivity)) {
    mainActivity = mainActivity.replace(
      /public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{/,
      onCreateSnippet
    );
  } else {
    console.error('Error: Could not recognize MainActivity class declaration to register GallerySaverPlugin.');
    process.exit(1);
  }
}

fs.writeFileSync(mainActivityPath, mainActivity, 'utf8');
console.log(`Patched MainActivity.java -> registerPlugin(GallerySaverPlugin.class)`);

// 3. Patch AndroidManifest.xml idempotently with legacy-only WRITE_EXTERNAL_STORAGE (maxSdkVersion="28")
if (!fs.existsSync(manifestPath)) {
  console.error(`Error: AndroidManifest.xml not found at ${manifestPath}`);
  process.exit(1);
}

let manifest = fs.readFileSync(manifestPath, 'utf8');
const permissionLine =
  '    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />';

if (!manifest.includes('android.permission.WRITE_EXTERNAL_STORAGE')) {
  if (!manifest.includes('<application')) {
    console.error('Error: <application tag not found in AndroidManifest.xml');
    process.exit(1);
  }
  manifest = manifest.replace(
    /(\s*<application\b)/,
    `\n    <!-- Needed only on Android 8-9 (API 26-28); Android 10+ uses Scoped Storage MediaStore with zero storage permissions -->\n${permissionLine}\n$1`
  );
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Patched AndroidManifest.xml -> WRITE_EXTERNAL_STORAGE (maxSdkVersion="28")');
} else if (!manifest.includes('maxSdkVersion="28"')) {
  manifest = manifest.replace(
    /<uses-permission\s+android:name="android\.permission\.WRITE_EXTERNAL_STORAGE"\s*\/?>/,
    '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />'
  );
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Updated AndroidManifest.xml -> scoped WRITE_EXTERNAL_STORAGE to maxSdkVersion="28"');
} else {
  console.log('AndroidManifest.xml already includes scoped WRITE_EXTERNAL_STORAGE (maxSdkVersion="28").');
}

console.log('Android native GallerySaver setup complete.');
