export const PAGE_PRESETS: Record<string, { width: number; height: number }> = {
  A4: { width: 595, height: 842 },
  A5: { width: 420, height: 595 },
  A3: { width: 842, height: 1191 },
  Letter: { width: 612, height: 792 },
  Legal: { width: 612, height: 1008 },
  'Landscape A4': { width: 842, height: 595 },
  'Landscape A3': { width: 1191, height: 842 },
  'Presentation 16:9': { width: 1280, height: 720 },
  'Presentation 4:3': { width: 1024, height: 768 },
  'Book A5': { width: 420, height: 595 },
  'Social Square': { width: 1080, height: 1080 },
};

/** Canonical paper name independent of orientation. Allow PDF point rounding. */
export function paperFormat(width: number, height: number): string | undefined {
  const short = Math.min(width, height), long = Math.max(width, height);
  return Object.entries(PAGE_PRESETS).find(([, preset]) =>
    Math.abs(short - Math.min(preset.width, preset.height)) <= 1 &&
    Math.abs(long - Math.max(preset.width, preset.height)) <= 1)?.[0];
}
