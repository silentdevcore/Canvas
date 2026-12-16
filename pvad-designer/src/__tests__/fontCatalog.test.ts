import fs from 'node:fs';
import path from 'node:path';

// The font pickers render one <option key={font}> per entry; a duplicate is a duplicate React key.
test('the editor font catalog lists every font once', () => {
  const source = fs.readFileSync(path.join(__dirname, '../components/Editor/SimplePvadSurface.tsx'), 'utf8');
  const start = source.indexOf('const FONT_FAMILIES = [');
  const catalog = source.slice(start, source.indexOf('];', start));
  const fonts = [...catalog.matchAll(/'([^']+)'/g)].map(match => match[1]);
  expect(fonts.length).toBeGreaterThan(50);
  expect(fonts.filter((font, index) => fonts.indexOf(font) !== index)).toEqual([]);
});
