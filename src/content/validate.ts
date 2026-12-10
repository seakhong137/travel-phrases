import { SITUATIONS, type Item, type Lang } from './types';

const HAN = /\p{Script=Han}/gu;

function pinyinSyllables(romanization: string): number {
  return romanization
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

export function validateItems(items: Item[], lang: Lang): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const priorities = new Set<string>();

  for (const item of items) {
    const err = (msg: string) => errors.push(`${item.id}: ${msg}`);
    if (ids.has(item.id)) err('duplicate id');
    ids.add(item.id);
    if (item.lang !== lang) err(`lang is ${item.lang}, expected ${lang}`);
    if (!SITUATIONS.includes(item.situation)) err(`unknown situation ${item.situation}`);
    if (!Number.isInteger(item.priority) || item.priority < 1) err('priority must be a positive integer');
    const pKey = `${item.kind}:${item.priority}`;
    if (priorities.has(pKey)) err(`duplicate priority ${item.priority} for ${item.kind}`);
    priorities.add(pKey);
    if (!item.text?.trim()) err('empty text');
    if (!item.meaning?.trim()) err('empty meaning');

    if (lang === 'zh') {
      if (!item.romanization?.trim()) {
        err('missing pinyin');
      } else {
        const han = (item.text.match(HAN) ?? []).length;
        const syl = pinyinSyllables(item.romanization);
        if (han !== syl) err(`pinyin has ${syl} syllables for ${han} characters`);
      }
      if (/[0-9]/.test(item.text)) err('digits in Chinese text');
    } else if (item.romanization !== undefined) {
      err('vi items must not have romanization');
    }
  }
  return errors;
}
