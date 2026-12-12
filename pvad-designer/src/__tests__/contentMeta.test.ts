import { CONTENT_LIBRARY } from '@/data/contentLibrary';
import { contentMeta, hasProperty } from '@/utils/contentMeta';

const meta = (id: string) => contentMeta(CONTENT_LIBRARY.find(entry => entry.id === id)!, 'en');

describe('content metadata', () => {
  it('describes blocks by what they contain', () => {
    expect(meta('invoice-header')).toMatchObject({ texts: 3, formFields: 0, dataFields: ['invoice.number', 'invoice.date'], word: 'native', pageCount: 0 });
    expect(meta('invoice-items').table).toEqual({ rows: 2, columns: 3 });
    expect(meta('form-address')).toMatchObject({ formFields: 5, word: 'simplified' });
    expect(meta('certificate-signatures')).toMatchObject({ signatures: 2, word: 'simplified' });
    expect(meta('report-chart')).toMatchObject({ charts: 1, word: 'placeholder' });
  });

  it('describes page kits by format and page count', () => {
    expect(meta('invoice-page')).toMatchObject({ format: 'a4Portrait', pageCount: 1 });
    expect(meta('certificate-page').format).toBe('a4Landscape');
    expect(meta('book-kit')).toMatchObject({ format: 'a5Portrait', pageCount: 10 });
    expect(meta('presentation-deck')).toMatchObject({ format: 'widescreen', pageCount: 4 });
  });

  it('matches the filter properties', () => {
    const blocks = CONTENT_LIBRARY.filter(entry => entry.kind === 'block').map(entry => contentMeta(entry, 'en'));
    expect(blocks).toHaveLength(17);
    expect(blocks.filter(item => hasProperty(item, 'wordComplete'))).toHaveLength(10);
    expect(blocks.filter(item => hasProperty(item, 'dataFields'))).toHaveLength(6);
    expect(blocks.filter(item => hasProperty(item, 'formFields'))).toHaveLength(4);
  });
});
