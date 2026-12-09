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

/**
 * Center-crops and compresses a user-selected image into a lightweight square JPEG
 * data URL suitable for persisting in the user's Firestore profile document.
 */
export async function fileToAvatarDataUrl(
  file: File,
  maxBytes = 42_000,
): Promise<string> {
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, or WebP).');
  }

  const source = await loadBitmap(file);
  const srcWidth = Math.max(1, source.width);
  const srcHeight = Math.max(1, source.height);
  const cropSide = Math.min(srcWidth, srcHeight);
  const cropX = Math.floor((srcWidth - cropSide) / 2);
  const cropY = Math.floor((srcHeight - cropSide) / 2);

  try {
    const sizes = [192, 144, 112];
    for (const targetSide of sizes) {
      const canvas = document.createElement('canvas');
      canvas.width = targetSide;
      canvas.height = targetSide;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Your browser cannot process images.');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetSide, targetSide);
      ctx.drawImage(
        source.image,
        cropX,
        cropY,
        cropSide,
        cropSide,
        0,
        0,
        targetSide,
        targetSide,
      );

      let quality = 0.84;
      while (quality >= 0.48) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length <= 68_000 && dataUrl.length * 0.75 <= maxBytes) {
          return dataUrl;
        }
        quality -= 0.08;
      }
    }
    throw new Error('Selected image is too detailed to compress cleanly. Try another photo.');
  } finally {
    if ('close' in source.image && typeof source.image.close === 'function') {
      source.image.close();
    }
  }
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
