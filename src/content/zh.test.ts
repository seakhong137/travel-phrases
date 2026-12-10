import zh from './zh.json';
import { validateItems } from './validate';
import { SITUATIONS, type Item } from './types';
import { getItems, getItem } from './index';

const items = zh as Item[];
const phrases = items.filter((i) => i.kind === 'phrase');
const signs = items.filter((i) => i.kind === 'sign');
const bare = (s: string) => s.replace(/[\p{P}\s]/gu, '');

test('zh content is valid', () => {
  expect(validateItems(items, 'zh')).toEqual([]);
});
test('has 280–320 phrases and 50–100 signs', () => {
  expect(phrases.length).toBeGreaterThanOrEqual(280);
  expect(phrases.length).toBeLessThanOrEqual(320);
  expect(signs.length).toBeGreaterThanOrEqual(50);
  expect(signs.length).toBeLessThanOrEqual(100);
});
test('every situation has at least 15 phrases', () => {
  for (const s of SITUATIONS) {
    expect(phrases.filter((p) => p.situation === s).length, s).toBeGreaterThanOrEqual(15);
  }
});
test('includes essentials in top 50', () => {
  const top = phrases.filter((p) => p.priority <= 50).map((p) => bare(p.text));
  for (const e of ['你好', '谢谢', '对不起', '多少钱', '厕所在哪里', '不要', '我不懂']) {
    expect(top, e).toContain(e);
  }
});
test('signs include the everyday ones', () => {
  const t = signs.map((s) => bare(s.text));
  for (const e of ['出口', '入口', '厕所', '洗手间', '元', '地铁', '菜单', '营业中', '推', '拉']) {
    expect(t, e).toContain(e);
  }
});
test('no erhua', () => {
  expect(items.filter((i) => /儿(?=[\p{P}\s]|$)/u.test(i.text) && !/^儿/u.test(i.text)).map((i) => i.text)).toEqual([]);
});
test('all checked flags are false', () => {
  expect(items.every((i) => i.checked === false)).toBe(true);
});
test('getItems and getItem', () => {
  expect(getItems('zh').length).toBe(items.length);
  expect(getItem('zh', 'zh-phrase-001')?.id).toBe('zh-phrase-001');
  expect(getItems('vi').length).toBeGreaterThan(300);
});
