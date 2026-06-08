export interface CompressionOptions {
  targetSizeKB?: number;
  quality?: number;
  maxWidth?: number;
  maxHeight?: number;
  format?: 'jpeg' | 'webp' | 'png';
}

export interface CompressionResult {
  blob: Blob;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  format: string;
  width: number;
  height: number;
}

export async function compressImage(
  file: File,
  options: CompressionOptions = {}
): Promise<CompressionResult> {
  const {
    targetSizeKB,
    quality = 0.8,
    maxWidth = 4096,
    maxHeight = 4096,
    format = 'jpeg',
  } = options;

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = async () => {
      URL.revokeObjectURL(url);
      try {
        let { width, height } = img;

        // Scale down if needed
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.floor(width * ratio);
          height = Math.floor(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, width, height);

        const mimeType = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';

        if (targetSizeKB) {
          // Binary search for right quality
          const result = await findQualityForTargetSize(canvas, mimeType, targetSizeKB * 1024);
          resolve({
            blob: result.blob,
            originalSize: file.size,
            compressedSize: result.blob.size,
            compressionRatio: ((file.size - result.blob.size) / file.size) * 100,
            format,
            width,
            height,
          });
        } else {
          const blob = await canvasToBlob(canvas, mimeType, quality);
          resolve({
            blob,
            originalSize: file.size,
            compressedSize: blob.size,
            compressionRatio: ((file.size - blob.size) / file.size) * 100,
            format,
            width,
            height,
          });
        }
      } catch (e) {
        reject(e);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
}

async function findQualityForTargetSize(
  canvas: HTMLCanvasElement,
  mimeType: string,
  targetBytes: number
): Promise<{ blob: Blob; quality: number }> {
  // PNG doesn't support quality, just return as-is
  if (mimeType === 'image/png') {
    const blob = await canvasToBlob(canvas, mimeType, 1);
    return { blob, quality: 1 };
  }

  let low = 0.01;
  let high = 1.0;
  let bestBlob: Blob | null = null;
  let bestQuality = 0.8;
  let iterations = 0;

  while (iterations < 12) {
    const mid = (low + high) / 2;
    const blob = await canvasToBlob(canvas, mimeType, mid);

    if (blob.size <= targetBytes) {
      bestBlob = blob;
      bestQuality = mid;
      low = mid;
    } else {
      high = mid;
    }

    if (high - low < 0.01) break;
    iterations++;
  }

  if (!bestBlob) {
    // Can't reach target, return lowest quality
    bestBlob = await canvasToBlob(canvas, mimeType, 0.01);
  }

  return { blob: bestBlob, quality: bestQuality };
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas to blob failed'));
      },
      mimeType,
      quality
    );
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
