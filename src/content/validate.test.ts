import { validateItems } from './validate';
import type { Item } from './types';

const vi = (over: Partial<Item> = {}): Item => ({
  id: 'vi-phrase-001', lang: 'vi', kind: 'phrase', text: 'Xin chào', meaning: 'Hello',
  situation: 'greetings', priority: 1, checked: false, ...over,
});
const zh = (over: Partial<Item> = {}): Item => ({
  id: 'zh-phrase-001', lang: 'zh', kind: 'phrase', text: '你好', romanization: 'nǐ hǎo',
  meaning: 'Hello', situation: 'greetings', priority: 1, checked: false, ...over,
});

test('accepts a valid vi item', () => {
  expect(validateItems([vi()], 'vi')).toEqual([]);
});
test('accepts a valid zh item', () => {
  expect(validateItems([zh()], 'zh')).toEqual([]);
});
test('rejects duplicate ids', () => {
  expect(validateItems([vi(), vi({ priority: 2 })], 'vi').length).toBeGreaterThan(0);
});
test('rejects wrong lang', () => {
  expect(validateItems([vi()], 'zh').some((e) => e.includes('vi-phrase-001'))).toBe(true);
});
test('rejects unknown situation', () => {
  expect(validateItems([vi({ situation: 'nightlife' as never })], 'vi').length).toBe(1);
});
test('rejects duplicate or non-integer priority within the same kind', () => {
  expect(validateItems([vi(), vi({ id: 'vi-phrase-002' })], 'vi').length).toBeGreaterThan(0);
  expect(validateItems([vi({ priority: 1.5 })], 'vi').length).toBe(1);
  expect(validateItems([vi(), vi({ id: 'vi-sign-001', kind: 'sign' })], 'vi')).toEqual([]);
});
test('rejects zh item without romanization', () => {
  expect(validateItems([zh({ romanization: undefined })], 'zh').length).toBe(1);
});
test('rejects zh item whose pinyin syllable count differs from Han character count', () => {
  expect(validateItems([zh({ romanization: 'nǐhǎo' })], 'zh').length).toBe(1);
  expect(validateItems([zh({ text: '你好！', romanization: 'nǐ hǎo!' })], 'zh')).toEqual([]);
});
test('rejects zh text containing ASCII digits', () => {
  expect(validateItems([zh({ text: '100元', romanization: 'yuán' })], 'zh').length).toBe(1);
});
test('rejects vi item with romanization', () => {
  expect(validateItems([vi({ romanization: 'xin chao' })], 'vi').length).toBe(1);
});
test('rejects empty text or meaning', () => {
  expect(validateItems([vi({ text: ' ' })], 'vi').length).toBe(1);
  expect(validateItems([vi({ meaning: '' })], 'vi').length).toBe(1);
});
