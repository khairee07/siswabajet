/**
 * Phone photos are often 3-10 MB, which is larger than what the server accepts.
 * Downscale and re-encode as JPEG in the browser before uploading.
 */
export async function fileToResizedDataUrl(
  file: File,
  maxSide = 1600,
  maxBytes = 3_000_000,
): Promise<{ dataUrl: string; mimeType: 'image/jpeg' }> {
  const source = await loadBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser cannot process images.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source.image, 0, 0, width, height);
  if ('close' in source.image && typeof source.image.close === 'function') {
    source.image.close();
  }

  let quality = 0.85;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  // base64 is ~4/3 the size of the binary data
  while (dataUrl.length * 0.75 > maxBytes && quality > 0.4) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  return { dataUrl, mimeType: 'image/jpeg' };
}

async function loadBitmap(
  file: File,
): Promise<{ image: CanvasImageSource & { close?: () => void }; width: number; height: number }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { image: bmp, width: bmp.width, height: bmp.height };
    } catch {
      // fall through to <img> decoding
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read this image.'));
      el.src = url;
    });
    return { image: img, width: img.naturalWidth, height: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}
