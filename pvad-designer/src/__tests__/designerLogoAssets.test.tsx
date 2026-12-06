/** @jest-environment jsdom */
import { readFileSync, existsSync } from 'node:fs';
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
  expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(['192x192', '512x512']);
  for (const icon of manifest.icons) {
    expect(icon.purpose).toBe('any');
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
