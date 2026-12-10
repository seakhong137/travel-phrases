import vi from './vi.json';
import { validateItems } from './validate';
import { SITUATIONS, type Item } from './types';
import { VI_TONES, VI_LETTERS } from './vi-guide';

const items = vi as Item[];
const phrases = items.filter((i) => i.kind === 'phrase');
const signs = items.filter((i) => i.kind === 'sign');
const bare = (s: string) => s.trim().replace(/[.!?…]+$/u, '').toLowerCase();

test('vi content is valid', () => {
  expect(validateItems(items, 'vi')).toEqual([]);
});
test('has 280–320 phrases and 30–60 signs', () => {
  expect(phrases.length).toBeGreaterThanOrEqual(280);
  expect(phrases.length).toBeLessThanOrEqual(320);
  expect(signs.length).toBeGreaterThanOrEqual(30);
  expect(signs.length).toBeLessThanOrEqual(60);
});
test('every situation has at least 15 phrases', () => {
  for (const s of SITUATIONS) {
    expect(phrases.filter((p) => p.situation === s).length, s).toBeGreaterThanOrEqual(15);
  }
});
test('includes essentials in top 50 priority', () => {
  const top = phrases.filter((p) => p.priority <= 50).map((p) => bare(p.text));
  for (const e of ['Xin chào', 'Cảm ơn', 'Xin lỗi', 'Bao nhiêu tiền?', 'Nhà vệ sinh ở đâu?', 'Không', 'Vâng']) {
    expect(top, e).toContain(bare(e));
  }
});
test('numbers cover 0–10, 20, 100, 1000, 10000, 100000', () => {
  const texts = items.map((p) => bare(p.text));
  for (const n of ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười',
    'hai mươi', 'một trăm', 'một nghìn', 'mười nghìn', 'một trăm nghìn']) {
    expect(texts, n).toContain(n);
  }
});
test('uses Northern forms', () => {
  const all = items.map((p) => p.text.toLowerCase());
  expect(all.some((t) => /(^|\s)ngàn(\s|$|[.,!?])/u.test(t))).toBe(false);
  expect(all.some((t) => t.includes('nghìn'))).toBe(true);
  expect(all.some((t) => t.includes('vâng'))).toBe(true);
});
test('all checked flags are false', () => {
  expect(items.every((i) => i.checked === false)).toBe(true);
});
test('VI_TONES has 6 entries with examples ma, mà, má, mả, mã, mạ', () => {
  expect(VI_TONES.map((t) => t.example)).toEqual(['ma', 'mà', 'má', 'mả', 'mã', 'mạ']);
  expect(VI_LETTERS.length).toBeGreaterThan(10);
});
