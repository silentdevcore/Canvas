import { validatePageGuides } from '@/utils/guides';
import { validateDocumentLayers } from '@/utils/layerTree';
it('validates finite fractional guide positions and rejects malformed metadata', () => {
  expect(() => validatePageGuides([{ id: 'g', axis: 'x', position: 123.125 }])).not.toThrow();
  for (const value of [[{ id: 'g', axis: 'z', position: 5 }], [{ id: 'g', axis: 'y', position: NaN }], [{ id: 'g', axis: 'x', position: -1 }]])
    expect(() => validatePageGuides(value)).toThrow('guides.invalid');
});
it('rejects guide IDs colliding with page or element identities across the document', () => {
  expect(() => validateDocumentLayers({ id: 'doc', pages: [{ id: 'page', elements: [], guides: [{ id: 'page', axis: 'x', position: 10 }] }] })).toThrow('guides.invalid');
});
