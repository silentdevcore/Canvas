/** A block of generated code that can be collapsed to its first line. Lines are one-based. */
export interface FoldRegion {
  start: number;
  end: number;
  /** Nesting depth: 0 for outermost blocks. */
  depth: number;
  /**
   * Identity that survives edits elsewhere in the design: the path of enclosing blocks, using the
   * element id for JSON objects that have one, so a collapsed element stays collapsed when other
   * elements are added above it.
   */
  key: string;
  /** First inner line, shown in the collapsed row as a hint of what is hidden. */
  preview: string;
  /** Trimmed closing line, e.g. `},` or `});`. */
  closing: string;
}

type Language = 'json' | 'csharp';

const OPENERS: Record<string, string> = { '{': '}', '[': ']' };
const CLOSERS = new Set(['}', ']']);
const PREVIEW_LENGTH = 48;

/** Finds multi-line `{ }` and `[ ]` blocks outside strings and comments. */
export function foldRegions(lines: readonly string[], language: Language): FoldRegion[] {
  const ends = new Map<number, number>();
  const stack: { line: number; close: string }[] = [];
  let blockComment = false;

  lines.forEach((text, index) => {
    let quote: '"' | "'" | null = null;
    let verbatim = false;
    for (let column = 0; column < text.length; column++) {
      const char = text[column];
      const next = text[column + 1];
      if (blockComment) {
        if (char === '*' && next === '/') { blockComment = false; column++; }
        continue;
      }
      if (quote) {
        if (verbatim && char === '"' && next === '"') { column++; continue; }
        if (!verbatim && char === '\\') { column++; continue; }
        if (char === quote) { quote = null; verbatim = false; }
        continue;
      }
      if (language === 'csharp') {
        if (char === '/' && next === '/') break;
        if (char === '/' && next === '*') { blockComment = true; column++; continue; }
        if (char === '@' && next === '"') { quote = '"'; verbatim = true; column++; continue; }
        if (char === "'") { quote = "'"; continue; }
      }
      if (char === '"') { quote = '"'; continue; }
      if (OPENERS[char]) { stack.push({ line: index, close: OPENERS[char] }); continue; }
      if (CLOSERS.has(char)) {
        const position = stack.map(item => item.close).lastIndexOf(char);
        if (position < 0) continue;
        const [open] = stack.splice(position);
        if (index > open.line) {
          let start = open.line;
          // C# puts the brace on its own line: fold from the statement that owns it.
          const owner = lines[start - 1]?.trim() ?? '';
          if (language === 'csharp' && lines[start].trim().startsWith('{') && start > 0 && owner && !/[{};]$/.test(owner)) start -= 1;
          ends.set(start, Math.max(ends.get(start) ?? 0, index));
        }
      }
    }
  });

  const sorted = [...ends.entries()].map(([start, end]) => ({ start, end })).sort((a, b) => a.start - b.start || b.end - a.end);
  const regions: FoldRegion[] = [];
  const open: FoldRegion[] = [];
  const siblings = new Map<string, number>();
  for (const { start, end } of sorted) {
    // `start` is zero-based here; regions store one-based lines.
    while (open.length && open[open.length - 1].end < start + 1) open.pop();
    const parent = open[open.length - 1];
    const firstInner = (lines[start + 1] ?? '').trim();
    const id = language === 'json' ? /^"id":\s*("(?:\\.|[^"\\])*")/.exec(firstInner)?.[1] : undefined;
    const label = id ? `id:${id}` : lines[start].trim();
    const scope = `${parent?.key ?? ''}>${label}`;
    const occurrence = siblings.get(scope) ?? 0;
    siblings.set(scope, occurrence + 1);
    // With the brace on its own line the first inner line is that brace; preview the line after it.
    const inner = language === 'csharp' && firstInner === '{' ? (lines[start + 2] ?? '').trim() : firstInner;
    const preview = inner.replace(/,$/, '');
    const region: FoldRegion = {
      start: start + 1,
      end: end + 1,
      depth: open.length,
      key: `${scope}#${occurrence}`,
      preview: preview.length > PREVIEW_LENGTH ? `${preview.slice(0, PREVIEW_LENGTH - 1)}…` : preview,
      closing: lines[end].trim(),
    };
    regions.push(region);
    open.push(region);
  }
  return regions;
}

/** The innermost region that contains `line` (its first line included). */
export function regionAt(regions: readonly FoldRegion[], line: number): FoldRegion | undefined {
  let found: FoldRegion | undefined;
  for (const region of regions) if (region.start <= line && line <= region.end && (!found || region.depth > found.depth)) found = region;
  return found;
}
