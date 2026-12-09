import { PDFArray, PDFDocument, PDFRawStream, decodePDFRawStream, type PDFRef } from 'pdf-lib';
import { imageToPdfBytes, type ImagePdfOptions } from '@/features/convert/imagePdf';

// Simulated import path: the server import and render are replaced by a stub that returns rendered pages
// (600 × 400 pt and 400 × 600 pt). The layout runs on the real pdf-lib output. This proves the page
// layout, not a real TIFF decoder or SDK output.
jest.mock('@/features/convert/convertFiles', () => {
  const actual = jest.requireActual('@/features/convert/convertFiles');
  return {
    ...actual,
    importDocument: jest.fn(async () => ({ pages: [] })),
    renderDocumentPdf: jest.fn(async () => {
      const { PDFDocument: Doc } = jest.requireActual('pdf-lib');
      const doc = await Doc.create();
      doc.addPage([600, 400]).drawRectangle({ x: 10, y: 10, width: 100, height: 50 });
      doc.addPage([400, 600]).drawRectangle({ x: 10, y: 10, width: 50, height: 100 });
      return new Blob([await doc.save()], { type: 'application/pdf' });
    }),
  };
});
jest.mock('@/services/ExportService', () => ({ __esModule: true, default: {} }));

const tiff = () => ({ id: 't', file: new File(['II*'], 'scan.tif', { type: 'image/tiff' }), rotation: 0 as const });
const base: ImagePdfOptions = { ocr: false, languages: [], pageSize: 'a4', orientation: 'auto', margin: 'none', quality: 'high' };
const sizes = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getPages().map(page => {
  const { width, height } = page.getSize();
  return [Math.round(width), Math.round(height)];
});

type Box = [number, number, number, number];
const expectBox = (actual: Box, expected: Box) => actual.forEach((value, index) => expect(value).toBeCloseTo(expected[index], 1));

/**
 * Where the first page's embedded content ends up: combines every `cm` matrix before the `Do` that
 * draws the embedded page and maps the source page (600 × 400 pt) through it.
 */
async function contentBox(bytes: Uint8Array): Promise<{ page: number[]; box: Box }> {
  const doc = await PDFDocument.load(bytes);
  const page = doc.getPages()[0];
  const contents = page.node.Contents()!;
  const streams = contents instanceof PDFArray ? contents.asArray().map(ref => doc.context.lookup(ref as PDFRef)) : [contents];
  const text = streams.map(stream => Buffer.from(stream instanceof PDFRawStream ? decodePDFRawStream(stream).decode() : (stream as unknown as { getContents(): Uint8Array }).getContents()).toString('latin1')).join('\n');
  const drawn = text.slice(0, text.indexOf(' Do'));
  // CTM' = M × CTM, as [a b c d e f].
  let [a, b, c, d, e, f] = [1, 0, 0, 1, 0, 0];
  for (const match of drawn.matchAll(/(-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) cm/g)) {
    const [ma, mb, mc, md, me, mf] = match.slice(1).map(Number);
    [a, b, c, d, e, f] = [ma * a + mb * c, ma * b + mb * d, mc * a + md * c, mc * b + md * d, me * a + mf * c + e, me * b + mf * d + f];
  }
  const map = (x: number, y: number) => [a * x + c * y + e, b * x + d * y + f];
  const [x0, y0] = map(0, 0);
  const [x1, y1] = map(600, 400);
  const { width, height } = page.getSize();
  return { page: [Math.round(width), Math.round(height)], box: [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)] };
}

describe('F-04: TIFF without text recognition follows the page options', () => {
  test('A5 landscape is applied instead of the import size', async () => {
    expect(await sizes(await imageToPdfBytes(tiff(), { ...base, pageSize: 'a5', orientation: 'landscape' }))).toEqual([[595, 420], [595, 420]]);
  });

  test('automatic orientation follows each rendered page', async () => {
    expect(await sizes(await imageToPdfBytes(tiff(), { ...base, pageSize: 'a5', orientation: 'auto' }))).toEqual([[595, 420], [420, 595]]);
  });

  test('a margin keeps the content inside the page', async () => {
    // Same page format for both margins, so only the placement can tell them apart.
    const none = await contentBox(await imageToPdfBytes(tiff(), { ...base, pageSize: 'letter', orientation: 'portrait', margin: 'none' }));
    const wide = await contentBox(await imageToPdfBytes(tiff(), { ...base, pageSize: 'letter', orientation: 'portrait', margin: 'wide' }));
    expect(none.page).toEqual([612, 792]);
    expect(wide.page).toEqual([612, 792]);
    // No margin: the 600 × 400 page is scaled to the full width (612 pt) and centred vertically.
    expectBox(none.box, [0, 192, 612, 600]);
    // Wide margin (56 pt): the content fits into 500 × 680 pt and keeps 56 pt from the left and right edges.
    expectBox(wide.box, [56, 229.33, 556, 562.67]);
    expect(wide.box[0]).toBeGreaterThanOrEqual(56 - 0.01);
    expect(wide.box[2]).toBeLessThanOrEqual(612 - 56 + 0.01);
    expect(wide.box[1]).toBeGreaterThanOrEqual(56 - 0.01);
    expect(wide.box[3]).toBeLessThanOrEqual(792 - 56 + 0.01);
  });

  test('"image size" keeps the rendered pages unchanged', async () => {
    expect(await sizes(await imageToPdfBytes(tiff(), { ...base, pageSize: 'image' }))).toEqual([[600, 400], [400, 600]]);
  });
});
