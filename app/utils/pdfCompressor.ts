import { PDFDocument } from 'pdf-lib';
import { formatFileSize } from './imageCompressor';

export interface PDFCompressionOptions {
  targetSizeKB?: number;
  imageQuality?: number;
  removeMetadata?: boolean;
}

export interface PDFCompressionResult {
  blob: Blob;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  pageCount: number;
}

/** Safely copy an ArrayBuffer so pdf-lib detaching it doesn't affect our copy */
function copyBuffer(buf: ArrayBuffer): ArrayBuffer {
  const copy = new ArrayBuffer(buf.byteLength);
  new Uint8Array(copy).set(new Uint8Array(buf));
  return copy;
}

/** Read a File into a fresh ArrayBuffer copy */
async function fileToBuffer(file: File): Promise<ArrayBuffer> {
  const raw = await file.arrayBuffer();
  return copyBuffer(raw);
}

export async function compressPDF(
  file: File,
  options: PDFCompressionOptions = {}
): Promise<PDFCompressionResult> {
  const {
    targetSizeKB,
    imageQuality = 0.7,
    removeMetadata = true,
  } = options;

  // Keep a pristine copy for potential re-render path
  const originalBuffer = await fileToBuffer(file);

  // --- Pass 1: pdf-lib structural compression ---
  const buf1 = copyBuffer(originalBuffer);
  const pdfDoc = await PDFDocument.load(buf1, { ignoreEncryption: true });
  const pageCount = pdfDoc.getPageCount();

  if (removeMetadata) {
    try {
      pdfDoc.setTitle('');
      pdfDoc.setAuthor('');
      pdfDoc.setSubject('');
      pdfDoc.setKeywords([]);
      pdfDoc.setProducer('SafePDF');
      pdfDoc.setCreator('SafePDF');
    } catch { /* ignore */ }
  }

  const pdfBytes = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false });
  // Use slice() to get a plain ArrayBuffer from the Uint8Array — never detached
  let blob = new Blob([pdfBytes.slice(0)], { type: 'application/pdf' });

  // --- Pass 2: if target size set and not met, re-render via canvas ---
  if (targetSizeKB && blob.size > targetSizeKB * 1024) {
    blob = await recompressPDFImages(originalBuffer, targetSizeKB * 1024, imageQuality);
  }

  return {
    blob,
    originalSize: file.size,
    compressedSize: blob.size,
    compressionRatio: ((file.size - blob.size) / file.size) * 100,
    pageCount,
  };
}

async function recompressPDFImages(
  originalBuffer: ArrayBuffer,
  targetBytes: number,
  quality: number
): Promise<Blob> {
  const pdfjsLib = await loadPDFJS();

  if (!pdfjsLib) {
    // Fallback: structural compress only
    const buf = copyBuffer(originalBuffer);
    const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
    const bytes = await pdfDoc.save({ useObjectStreams: true });
    return new Blob([bytes.slice(0)], { type: 'application/pdf' });
  }

  // Render every page to canvas, re-embed as JPEG
  // pdf.js needs its own copy of the data
  const data = new Uint8Array(copyBuffer(originalBuffer));
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdf = await loadingTask.promise;
  const numPages = pdf.numPages;

  const newPdf = await PDFDocument.create();

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.5 });

    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d')!;
    await page.render({ canvasContext: ctx, viewport }).promise;

    const imageDataUrl = canvas.toDataURL('image/jpeg', quality);
    const imageBytes = base64ToUint8Array(imageDataUrl.split(',')[1]);
    const embeddedImage = await newPdf.embedJpg(imageBytes);

    const newPage = newPdf.addPage([viewport.width, viewport.height]);
    newPage.drawImage(embeddedImage, { x: 0, y: 0, width: viewport.width, height: viewport.height });
  }

  const bytes = await newPdf.save({ useObjectStreams: true });
  const blob = new Blob([bytes.slice(0)], { type: 'application/pdf' });

  // Retry with lower quality if still over target
  if (blob.size > targetBytes && quality > 0.1) {
    return recompressPDFImages(originalBuffer, targetBytes, Math.max(0.1, quality - 0.15));
  }

  return blob;
}

async function loadPDFJS(): Promise<any> {
  if (typeof window === 'undefined') return null;
  if ((window as any).pdfjsLib) return (window as any).pdfjsLib;

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      const lib = (window as any).pdfjsLib;
      if (lib) {
        lib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }
      resolve(lib ?? null);
    };
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
}

export async function mergePDFs(files: File[]): Promise<Blob> {
  const mergedPdf = await PDFDocument.create();

  for (const file of files) {
    const buf = await fileToBuffer(file);
    try {
      const pdf = await PDFDocument.load(buf, { ignoreEncryption: true });
      const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      pages.forEach((p) => mergedPdf.addPage(p));
    } catch (e) {
      throw new Error(`Failed to merge "${file.name}". It may be corrupted or password-protected.`);
    }
  }

  const mergedBytes = await mergedPdf.save({ useObjectStreams: true });
  return new Blob([mergedBytes.slice(0)], { type: 'application/pdf' });
}

export async function getPDFPageCount(file: File): Promise<number> {
  try {
    const buf = await fileToBuffer(file);
    const pdf = await PDFDocument.load(buf, { ignoreEncryption: true });
    return pdf.getPageCount();
  } catch {
    return 0;
  }
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export { formatFileSize };
