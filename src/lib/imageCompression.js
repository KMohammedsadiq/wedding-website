import imageCompression from 'browser-image-compression';

/**
 * Generates two compressed derivatives of a user-selected image in the browser:
 * 1. Thumbnail: max 500px width/height, WebP, target ~40-60 KB
 * 2. Full Image: max 2048px width/height, JPEG, target < 1.5 MB
 */
export async function compressWeddingPhoto(file) {
  const [thumbFile, fullFile] = await Promise.all([
    imageCompression(file, {
      maxWidthOrHeight: 500,
      maxSizeMB: 0.055,
      fileType: 'image/webp',
      initialQuality: 0.82,
      useWebWorker: true,
    }),
    imageCompression(file, {
      maxWidthOrHeight: 2048,
      maxSizeMB: 1.45,
      fileType: 'image/jpeg',
      initialQuality: 0.88,
      useWebWorker: true,
    }),
  ]);

  return { thumbFile, fullFile };
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
