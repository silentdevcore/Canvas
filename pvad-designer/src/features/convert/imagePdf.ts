import { PDFDocument } from 'pdf-lib';
import ExportService from '@/services/ExportService';
import { ConvertError, classifyError, extensionOf, importDocument, renderDocumentPdf } from './convertFiles';

export type ImagePageSize = 'a4' | 'image' | 'letter' | 'a5';
export type ImageOrientation = 'auto' | 'portrait' | 'landscape';
export type ImageMargin = 'none' | 'narrow' | 'wide';
export type ImageQuality = 'high' | 'medium' | 'small';
export type ImageRotation = 0 | 90 | 180 | 270;

export interface ImageEntry {
  id: string;
  file: File;
  rotation: ImageRotation;
  width?: number;
  height?: number;
}

export interface ImagePdfOptions {
  ocr: boolean;
  languages: string[];
  pageSize: ImagePageSize;
  orientation: ImageOrientation;
  margin: ImageMargin;
  quality: ImageQuality;
}

/** Server limits from ImageToPdfConversionOptions. */
export const IMAGE_LIMITS = { maxBytes: 25 * 1024 * 1024, maxPixels: 40_000_000 };

export const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'tif', 'tiff'];
const OCR_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'bmp', 'tif', 'tiff']);
const PAGE_POINTS: Record<Exclude<ImagePageSize, 'image'>, [number, number]> = {
  a4: [595, 842], letter: [612, 792], a5: [420, 595],
};
const MARGIN_POINTS: Record<ImageMargin, number> = { none: 0, narrow: 24, wide: 56 };
const JPEG_QUALITY: Record<ImageQuality, number> = { high: 0.92, medium: 0.8, small: 0.6 };

export const isImageFile = (file: Pick<File, 'name' | 'type'>) =>
  IMAGE_EXTENSIONS.includes(extensionOf(file)) || file.type.startsWith('image/');

/** TIFF cannot be decoded by browsers; such images go through the server. */
export const isBrowserDecodable = (file: Pick<File, 'name'>) => !['tif', 'tiff'].includes(extensionOf(file));

export const supportsOcr = (file: Pick<File, 'name'>) => OCR_EXTENSIONS.has(extensionOf(file));

/** Decodes an image with its EXIF orientation applied. */
async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new ConvertError('damaged', `The image ${file.name} cannot be read.`);
  }
}

/** Pixel size after EXIF orientation, or null when the browser cannot read the image. */
export async function readImageSize(file: File): Promise<{ width: number; height: number } | null> {
  if (!isBrowserDecodable(file)) return null;
  try {
    const bitmap = await decode(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return null;
  }
}

function rotatedSize(width: number, height: number, rotation: ImageRotation) {
  return rotation === 90 || rotation === 270 ? { width: height, height: width } : { width, height };
}

/** Draws the image rotated onto a canvas and encodes it. */
async function encode(entry: ImageEntry, type: 'image/jpeg' | 'image/png', quality: number): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const bitmap = await decode(entry.file);
  const size = rotatedSize(bitmap.width, bitmap.height, entry.rotation);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) throw new ConvertError('failed', 'The browser cannot draw images.');
  if (type === 'image/jpeg') {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, size.width, size.height);
  }
  context.translate(size.width / 2, size.height / 2);
  context.rotate((entry.rotation * Math.PI) / 180);
  context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  bitmap.close();
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality));
  if (!blob) throw new ConvertError('failed', 'The image could not be encoded.');
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width: size.width, height: size.height };
}

/** Page size in points for an image of the given pixel size. */
export function pageFor(options: Pick<ImagePdfOptions, 'pageSize' | 'orientation'>, width: number, height: number): [number, number] {
  if (options.pageSize === 'image') return [width * 0.75, height * 0.75];
  const [short, long] = PAGE_POINTS[options.pageSize];
  const landscape = options.orientation === 'landscape' || (options.orientation === 'auto' && width > height);
  return landscape ? [long, short] : [short, long];
}

async function assertPdf(blob: Blob) {
  const head = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...head) !== '%PDF-') throw new ConvertError('failed', 'The server did not return a PDF.');
}

/** One image as a PDF document (bytes), following the options. */
export async function imageToPdfBytes(entry: ImageEntry, options: ImagePdfOptions): Promise<Uint8Array> {
  if (options.ocr) {
    if (!supportsOcr(entry.file)) throw new ConvertError('unsupported', `Text recognition does not support .${extensionOf(entry.file)}.`);
    // Rotation happens in the browser; TIFF cannot be redrawn and is sent as it is.
    const upload = entry.rotation !== 0 && isBrowserDecodable(entry.file)
      ? new File([(await encode(entry, 'image/png', 1)).bytes as BlobPart], entry.file.name.replace(/\.[^.]+$/, '.png'), { type: 'image/png' })
      : entry.file;
    const size = entry.width && entry.height ? rotatedSize(entry.width, entry.height, entry.rotation) : null;
    const [pageWidth, pageHeight] = options.pageSize === 'image' || !size
      ? (options.pageSize === 'image' ? [undefined, undefined] : PAGE_POINTS[options.pageSize])
      : pageFor(options, size.width, size.height);
    let blob: Blob;
    try {
      blob = await ExportService.imageOcrPdfBlob(upload, pageWidth, pageHeight, {
        languages: options.languages.join('+') || 'eng',
        includeBackgroundImage: true,
        enablePreprocessing: true,
      });
    } catch (error) {
      throw classifyError(error, 'import');
    }
    await assertPdf(blob);
    return new Uint8Array(await blob.arrayBuffer());
  }

  if (!isBrowserDecodable(entry.file)) {
    // TIFF without text recognition: import on the server and render.
    let blob: Blob;
    try {
      blob = await renderDocumentPdf(await importDocument(entry.file, 'image'), entry.file.name.replace(/\.[^.]+$/, ''));
    } catch (error) {
      throw classifyError(error, 'render');
    }
    await assertPdf(blob);
    // The server renders at the imported size; place its pages like any other image.
    return fitPdfPages(new Uint8Array(await blob.arrayBuffer()), options);
  }

  const document = await PDFDocument.create();
  await addImagePage(document, entry, options);
  return document.save();
}

async function addImagePage(document: PDFDocument, entry: ImageEntry, options: ImagePdfOptions) {
  const ext = extensionOf(entry.file);
  const keepPng = ext === 'png' && options.quality === 'high';
  const encoded = await encode(entry, keepPng ? 'image/png' : 'image/jpeg', JPEG_QUALITY[options.quality]);
  const image = keepPng ? await document.embedPng(encoded.bytes) : await document.embedJpg(encoded.bytes);
  const [pageWidth, pageHeight] = pageFor(options, encoded.width, encoded.height);
  const margin = options.pageSize === 'image' ? 0 : MARGIN_POINTS[options.margin];
  const page = document.addPage([pageWidth, pageHeight]);
  const boxWidth = pageWidth - margin * 2;
  const boxHeight = pageHeight - margin * 2;
  const scale = Math.min(boxWidth / encoded.width, boxHeight / encoded.height);
  const width = encoded.width * scale;
  const height = encoded.height * scale;
  page.drawImage(image, { x: (pageWidth - width) / 2, y: (pageHeight - height) / 2, width, height });
}

/**
 * Lays rendered PDF pages out on the chosen page size, orientation and margin. "Image size" keeps the
 * pages as they are. Quality is not applied here: the pages are already rendered by the server.
 */
export async function fitPdfPages(bytes: Uint8Array, options: Pick<ImagePdfOptions, 'pageSize' | 'orientation' | 'margin'>): Promise<Uint8Array> {
  if (options.pageSize === 'image') return bytes;
  const source = await PDFDocument.load(bytes);
  const target = await PDFDocument.create();
  const embedded = await target.embedPages(source.getPages());
  const margin = MARGIN_POINTS[options.margin];
  for (const page of embedded) {
    // pageFor expects pixels for "image"; for fixed sizes only the aspect counts.
    const [pageWidth, pageHeight] = pageFor(options, page.width, page.height);
    const placed = target.addPage([pageWidth, pageHeight]);
    const scale = Math.min((pageWidth - margin * 2) / page.width, (pageHeight - margin * 2) / page.height);
    const width = page.width * scale;
    const height = page.height * scale;
    placed.drawPage(page, { x: (pageWidth - width) / 2, y: (pageHeight - height) / 2, width, height });
  }
  return target.save();
}

/** Appends all pages of a PDF to the target document. */
export async function appendPdf(target: PDFDocument, bytes: Uint8Array) {
  const source = await PDFDocument.load(bytes);
  const pages = await target.copyPages(source, source.getPageIndices());
  pages.forEach(page => target.addPage(page));
}

export function toPdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
