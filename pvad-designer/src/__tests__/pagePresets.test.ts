import { paperFormat } from '@/utils/pagePresets';

it('recognizes canonical paper sizes in either orientation and accepts PDF point rounding', () => {
  expect(paperFormat(595, 842)).toBe('A4');
  expect(paperFormat(842, 595)).toBe('A4');
  expect(paperFormat(595.28, 841.89)).toBe('A4');
  expect(paperFormat(1191, 842)).toBe('A3');
  expect(paperFormat(595, 420)).toBe('A5');
  expect(paperFormat(792, 612)).toBe('Letter');
});

it('distinguishes custom and presentation dimensions without changing them', () => {
  expect(paperFormat(500, 700)).toBeUndefined();
  expect(paperFormat(1080, 1080)).toBe('Social Square');
  expect(paperFormat(1280, 720)).toBe('Presentation 16:9');
  expect(paperFormat(720, 1280)).toBe('Presentation 16:9');
});
