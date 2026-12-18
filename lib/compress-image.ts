/**
 * Compress an image file using Canvas before uploading.
 * Returns a new File clamped to maxW×maxH at the given quality.
 */
export async function compressImage(
  source: File | Blob,
  options: {
    maxWidth: number;
    maxHeight: number;
    quality?: number;
    outputType?: string;
    fileName?: string;
  },
): Promise<File> {
  const {
    maxWidth,
    maxHeight,
    quality = 0.85,
    outputType = "image/jpeg",
    fileName,
  } = options;

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(source);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxWidth || height > maxHeight) {
        const scale = Math.min(maxWidth / width, maxHeight / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) { reject(new Error("canvas not supported")); return; }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) { reject(new Error("compression failed")); return; }
          const name =
            fileName ||
            (source instanceof File
              ? source.name.replace(/\.[^.]+$/, ".jpg")
              : `image-${Date.now()}.jpg`);
          resolve(new File([blob], name, { type: outputType }));
        },
        outputType,
        quality,
      );
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image load failed")); };
    img.src = url;
  });
}

export const COMPRESS_PROFILE_PHOTO = { maxWidth: 800, maxHeight: 800, quality: 0.85 } as const;
export const COMPRESS_BANNER = { maxWidth: 1600, maxHeight: 500, quality: 0.85 } as const;
export const COMPRESS_GALLERY = { maxWidth: 1200, maxHeight: 1200, quality: 0.82 } as const;
export const COMPRESS_SITE_IMAGE = { maxWidth: 1920, maxHeight: 1080, quality: 0.85 } as const;
