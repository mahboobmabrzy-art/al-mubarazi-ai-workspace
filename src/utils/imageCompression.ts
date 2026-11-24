export interface CompressedImageResult {
  dataUrl: string;
  sizeKB: number;
  width: number;
  height: number;
}

/**
 * Compresses an image File on-device via HTML5 Canvas into a lightweight JPEG data URL.
 * Targets ~60-150 KB so documents stay fast on mobile (Xiaomi Redmi Note 11) and fit safely
 * inside both localStorage and Firestore 1MB document limits.
 */
export async function compressImageFile(
  file: File,
  options?: { maxWidth?: number; maxHeight?: number; quality?: number }
): Promise<CompressedImageResult> {
  const maxWidth = options?.maxWidth ?? 960;
  const maxHeight = options?.maxHeight ?? 960;
  const quality = options?.quality ?? 0.62;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة المحدد'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('ملف الصورة فارغ'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('تعذر معالجة الصورة — تأكد أن الملف صورة صالحة'));
      img.onload = () => {
        let targetW = img.width || maxWidth;
        let targetH = img.height || maxHeight;

        if (targetW > maxWidth || targetH > maxHeight) {
          const ratio = Math.min(maxWidth / targetW, maxHeight / targetH);
          targetW = Math.max(1, Math.round(targetW * ratio));
          targetH = Math.max(1, Math.round(targetH * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('المتصفح لا يدعم ضغط الصور'));
          return;
        }

        // Fill white backdrop in case source is PNG with transparency
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        let currentQuality = quality;
        let dataUrl = canvas.toDataURL('image/jpeg', currentQuality);

        // If still > 220 KB, step down quality once more to keep cloud/local storage lean
        if (dataUrl.length > 300_000) {
          currentQuality = Math.max(0.42, currentQuality - 0.18);
          dataUrl = canvas.toDataURL('image/jpeg', currentQuality);
        }

        const sizeKB = Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024));
        resolve({
          dataUrl,
          sizeKB,
          width: targetW,
          height: targetH
        });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}
