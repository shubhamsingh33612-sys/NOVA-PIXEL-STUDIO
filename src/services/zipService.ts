import JSZip from 'jszip';
import type { ImageQueueItem } from '../types';

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Allow browser download manager to consume blob before revoking
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function createZipFromResults(
  items: ImageQueueItem[],
  zipFilename = 'nova-pixel-studio-batch.zip',
  onProgress?: (percent: number) => void
): Promise<{ filename: string; count: number; size: number }> {
  const ready = items.filter((item) => item.status === 'done' && item.result);
  if (ready.length === 0) {
    throw new Error('No processed images are ready to bundle into a ZIP archive.');
  }

  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (const item of ready) {
    const result = item.result!;
    let name = result.filename;
    if (usedNames.has(name.toLowerCase())) {
      const dot = name.lastIndexOf('.');
      const base = dot > 0 ? name.slice(0, dot) : name;
      const ext = dot > 0 ? name.slice(dot) : '';
      let counter = 2;
      while (usedNames.has(`${base}-${counter}${ext}`.toLowerCase())) {
        counter++;
      }
      name = `${base}-${counter}${ext}`;
    }
    usedNames.add(name.toLowerCase());
    zip.file(name, result.blob);
  }

  const zipBlob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
    (metadata) => {
      onProgress?.(Math.round(metadata.percent));
    }
  );

  triggerBlobDownload(zipBlob, zipFilename.endsWith('.zip') ? zipFilename : `${zipFilename}.zip`);

  return {
    filename: zipFilename,
    count: ready.length,
    size: zipBlob.size,
  };
}
