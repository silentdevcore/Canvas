/** @jest-environment jsdom */
import { readFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import BrandLogo from '@/components/Brand/BrandLogo';

const app = resolve(process.cwd());
const read = (file: string) => readFileSync(resolve(app, file), 'utf8');

test('all public logo variants are local vector artwork with accessible product names', () => {
  for (const product of ['designer', 'pdf', 'spreadsheet'] as const) {
    for (const variant of ['color', 'dark', 'black', 'white'] as const) {
      const container = document.createElement('div');
      container.innerHTML = renderToStaticMarkup(<BrandLogo product={product} variant={variant} />);
      const img = container.querySelector('img')!;
      expect(img.alt).toBe({ designer: 'PVADE', pdf: 'PVADP', spreadsheet: 'PVADS' }[product]);
      const svg = read('public' + img.getAttribute('src'));
      expect(svg).toContain('<path');
      expect(svg).not.toMatch(/<(?:script|image|text)\b|(?:href|src)=["']https?:/i);
    }
  }
});

test('responsive artwork has a local square fallback and can defer its name to a parent link', () => {
  const container = document.createElement('div');
  container.innerHTML = renderToStaticMarkup(<BrandLogo responsive decorative />);
  expect(container.querySelector('img')!.alt).toBe('');
  const source = container.querySelector('source')!;
  expect(read('public' + source.getAttribute('srcset'))).toContain('viewBox="0 0 512 512"');
});

test('designer installation retains project launch contracts and local square icons', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  expect(manifest).toMatchObject({ id: '/', name: 'PVADE Designer', short_name: 'PVADE', start_url: '/', scope: '/',
    launch_handler: { client_mode: 'navigate-new' }, file_handlers: [{ action: '/open-project',
      launch_type: 'multiple-clients', accept: { 'application/vnd.pvad.pvadp+zip': ['.pvadp'],
        'application/vnd.pvad.pvads+zip': ['.pvads'] } }] });
  expect(manifest.icons.map((icon: { sizes: string; purpose: string }) => `${icon.sizes} ${icon.purpose}`))
    .toEqual(['192x192 any', '512x512 any', '192x192 maskable', '512x512 maskable']);
  for (const icon of manifest.icons) {
    expect(existsSync(resolve(app, 'public' + icon.src))).toBe(true);
    const png = readFileSync(resolve(app, 'public' + icon.src));
    const size = Number(icon.sizes.split('x')[0]);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
  }
  const html = read('index.html');
  expect(html).toContain('href="/brand/favicon.svg"');
  expect(html).toContain('href="/brand/favicon.ico"');
  expect(html).toContain('href="/brand/apple-touch-icon.png"');
});

/** Decodes an 8-bit, non-interlaced RGB or RGBA PNG with Node's zlib only. */
function decodePng(file: string) {
  const data = readFileSync(resolve(app, file));
  const width = data.readUInt32BE(16), height = data.readUInt32BE(20), colorType = data[25];
  expect([data[24], data[28], [2, 6].includes(colorType)]).toEqual([8, 0, true]);
  const channels = colorType === 6 ? 4 : 3;
  const parts: Buffer[] = [];
  for (let offset = 8; offset < data.length;) {
    const length = data.readUInt32BE(offset), type = data.toString('ascii', offset + 4, offset + 8);
    if (type === 'IDAT') parts.push(data.subarray(offset + 8, offset + 8 + length));
    offset += length + 12;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * channels, pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x += 1) {
      const value = raw[y * (stride + 1) + 1 + x];
      const left = x >= channels ? pixels[y * stride + x - channels] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const upLeft = y > 0 && x >= channels ? pixels[(y - 1) * stride + x - channels] : 0;
      const paeth = () => { const p = left + up - upLeft, a = Math.abs(p - left), b = Math.abs(p - up), c = Math.abs(p - upLeft);
        return a <= b && a <= c ? left : b <= c ? up : upLeft; };
      const predictor = [0, left, up, (left + up) >> 1, paeth()][filter];
      pixels[y * stride + x] = (value + predictor) & 0xff;
    }
  }
  return { width, height, channels, pixels };
}

test.each(['192x192', '512x512'])('maskable %s icon keeps the whole mark inside the 80 %% safe circle', size => {
  const { width, height, channels, pixels } = decodePng(`public/brand/maskable-${size}.png`);
  const navy = [0x06, 0x2d, 0x55];
  let farthest = 0, content = 0;
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const at = (y * width + x) * channels;
    const distance = Math.abs(pixels[at] - navy[0]) + Math.abs(pixels[at + 1] - navy[1]) + Math.abs(pixels[at + 2] - navy[2]);
    if (distance <= 60) continue;
    content += 1;
    farthest = Math.max(farthest, Math.hypot(x + 0.5 - width / 2, y + 0.5 - height / 2));
  }
  expect(content).toBeGreaterThan(width * height * 0.05); // the mark is really there
  expect(farthest).toBeLessThanOrEqual(width * 0.4); // radius of the safe zone
  // Full-bleed: the corners are background, so any platform mask shape shows navy there.
  for (const at of [0, (width - 1) * channels, (height * width - 1) * channels])
    expect([...pixels.subarray(at, at + 3)]).toEqual(navy);
});
