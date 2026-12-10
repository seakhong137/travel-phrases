import { searchItems } from './search';
import type { Item } from '../content/types';

const it = (id: string, text: string, meaning: string, priority: number, romanization?: string): Item => ({
  id, lang: romanization ? 'zh' : 'vi', kind: 'phrase', text, meaning, priority,
  situation: 'greetings', checked: false, ...(romanization ? { romanization } : {}),
});
const zh = [
  it('z1', '谢谢', 'Thank you', 2, 'xiè xie'),
  it('z2', '厕所在哪里？', 'Where is the toilet?', 5, 'cè suǒ zài nǎ lǐ'),
  it('z3', '厕所', 'Toilet', 40, 'cè suǒ'),
];
const vi = [
  it('v1', 'Cảm ơn', 'Thank you', 1),
  it('v2', 'Đi thẳng', 'Go straight', 3),
  it('v3', 'Cảm ơn nhiều', 'Thank you very much', 9),
];

test('matches English meaning, case-insensitive', () => {
  expect(searchItems(zh, 'TOILET').map((i) => i.id)).toEqual(['z3', 'z2']);
});
test('matches target text', () => {
  expect(searchItems(zh, '厕所').map((i) => i.id)).toEqual(['z3', 'z2']);
  expect(searchItems(vi, 'cảm ơn').map((i) => i.id)).toEqual(['v1', 'v3']);
});
test('matches without tone marks or spaces', () => {
  expect(searchItems(zh, 'xie xie').map((i) => i.id)).toEqual(['z1']);
  expect(searchItems(zh, 'xiexie').map((i) => i.id)).toEqual(['z1']);
  expect(searchItems(vi, 'cam on').map((i) => i.id)).toEqual(['v1', 'v3']);
  expect(searchItems(vi, 'di thang').map((i) => i.id)).toEqual(['v2']);
});
test('empty query returns nothing', () => {
  expect(searchItems(vi, '   ')).toEqual([]);
});
test('exact matches first, then by priority', () => {
  expect(searchItems(vi, 'thank you').map((i) => i.id)).toEqual(['v1', 'v3']);
  expect(searchItems(vi, 'thank you very much').map((i) => i.id)).toEqual(['v3']);
});
