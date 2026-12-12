import { foldRegions, regionAt } from '@/utils/codeFolding';

describe('code folding regions', () => {
  const json = JSON.stringify({
    name: 'Offer { not a block [',
    pages: [{ id: 'p1', elements: [{ id: 'a', type: 'text', style: { fontSize: 12 } }, { id: 'b', type: 'text', style: { fontSize: 14 } }] }],
    empty: {},
  }, null, 2).split('\n');

  it('finds nested JSON objects and arrays, ignoring brackets in strings and single-line blocks', () => {
    const regions = foldRegions(json, 'json');
    expect(regions[0]).toMatchObject({ start: 1, end: json.length, depth: 0 });
    const pages = regions.find(region => json[region.start - 1].includes('"pages"'))!;
    expect(pages).toMatchObject({ depth: 1, closing: '],' });
    const element = regions.find(region => region.key.includes('id:"a"'))!;
    expect(json[element.start]).toContain('"id": "a"');
    expect(element.preview).toBe('"id": "a"');
    expect(element.depth).toBe(4);
    expect(regions.some(region => json[region.start - 1].includes('"empty"'))).toBe(false);
    expect(regions.some(region => json[region.start - 1].includes('"name"'))).toBe(false);
  });

  it('keeps keys stable when content is added above a block', () => {
    const before = foldRegions(json, 'json').find(region => region.key.includes('id:"b"'))!;
    const grown = JSON.stringify({
      name: 'Offer { not a block [',
      pages: [{ id: 'p1', elements: [{ id: 'new', type: 'text' }, { id: 'a', type: 'text', style: { fontSize: 12 } }, { id: 'b', type: 'text', style: { fontSize: 14 } }] }],
      empty: {},
    }, null, 2).split('\n');
    const after = foldRegions(grown, 'json').find(region => region.key === before.key)!;
    expect(after.start).toBeGreaterThan(before.start);
    expect(grown[after.start]).toContain('"id": "b"');
  });

  it('folds C# blocks from the statement that owns a brace on its own line and skips strings and comments', () => {
    const csharp = [
      'var document = new Document',      // 1
      '{',                                  // 2
      '    Title = "Offer {",',             // 3
      '    // } not a closer',              // 4
      '    Pages =',                        // 5
      '    {',                              // 6
      '        new Page { Width = 595 },',  // 7
      '        new Page',                   // 8
      '        {',                          // 9
      "            Mark = '}',",            // 10
      '            Note = @"a ""}"" b",',   // 11
      '        },',                         // 12
      '    },',                             // 13
      '    /* { */',                        // 14
      '};',                                 // 15
    ];
    const regions = foldRegions(csharp, 'csharp');
    expect(regions.map(region => [region.start, region.end, region.depth])).toEqual([[1, 15, 0], [5, 13, 1], [8, 12, 2]]);
    expect(regions[0]).toMatchObject({ preview: 'Title = "Offer {"', closing: '};' });
    expect(regionAt(regions, 10)).toMatchObject({ start: 8 });
    expect(regionAt(regions, 8)).toMatchObject({ start: 8 });
    expect(regionAt(regions, 3)).toMatchObject({ start: 1 });
  });
});
