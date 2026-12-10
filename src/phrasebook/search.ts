import type { Item } from '../content/types';

function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[\p{P}\p{S}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
const squash = (s: string) => s.replace(/\s/g, '');

export function searchItems(items: Item[], query: string): Item[] {
  const q = fold(query);
  if (!q) return [];
  const qs = squash(q);
  const scored: { item: Item; exact: boolean }[] = [];
  for (const item of items) {
    const fields = [item.meaning, item.text, item.romanization ?? ''].map(fold);
    const hit = fields.some((f) => f.includes(q) || squash(f).includes(qs));
    if (!hit) continue;
    const exact = fields.some((f) => f === q || squash(f) === qs);
    scored.push({ item, exact });
  }
  return scored
    .sort((a, b) => Number(b.exact) - Number(a.exact) || a.item.priority - b.item.priority)
    .map((s) => s.item);
}
