import vi from './vi.json';
import zh from './zh.json';
import type { Item, Lang } from './types';

const BY_LANG: Record<Lang, Item[]> = { vi: vi as Item[], zh: zh as Item[] };

export function getItems(lang: Lang): Item[] {
  return BY_LANG[lang];
}

export function getItem(lang: Lang, id: string): Item | undefined {
  return BY_LANG[lang].find((i) => i.id === id);
}
