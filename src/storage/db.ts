import { get, set } from 'idb-keyval';
import type { Lang } from '../content/types';
import type { CardState } from '../learn/srs';

export interface Settings {
  lang: Lang;
  newPerDay: Record<Lang, number>;
  openrouterKey?: string;
  aiModel?: Record<Lang, string>;
  /** Colour theme; missing means follow the phone ('system'). */
  theme?: 'system' | 'light' | 'dark';
}

export const DEFAULT_SETTINGS: Settings = { lang: 'vi', newPerDay: { vi: 12, zh: 6 } };

export async function loadSettings(): Promise<Settings> {
  return (await get<Settings>('settings')) ?? structuredClone(DEFAULT_SETTINGS);
}
export function saveSettings(s: Settings): Promise<void> {
  return set('settings', s);
}

export async function loadProgress(lang: Lang): Promise<Record<string, CardState>> {
  return (await get<Record<string, CardState>>(`progress:${lang}`)) ?? {};
}
export async function saveCardState(lang: Lang, itemId: string, s: CardState): Promise<void> {
  const all = await loadProgress(lang);
  all[itemId] = s;
  await set(`progress:${lang}`, all);
}

export async function loadFavourites(lang: Lang): Promise<string[]> {
  return (await get<string[]>(`fav:${lang}`)) ?? [];
}
export async function toggleFavourite(lang: Lang, itemId: string): Promise<string[]> {
  const favs = await loadFavourites(lang);
  const next = favs.includes(itemId) ? favs.filter((f) => f !== itemId) : [...favs, itemId];
  await set(`fav:${lang}`, next);
  return next;
}

interface StoredRecording { type: string; data: ArrayBuffer; }

// Stored as raw bytes: Blobs in IndexedDB have been unreliable on older iOS Safari.
export async function saveRecording(lang: Lang, itemId: string, blob: Blob): Promise<void> {
  const rec: StoredRecording = { type: blob.type, data: await blob.arrayBuffer() };
  await set(`rec:${lang}:${itemId}`, rec);
}
export async function loadRecording(lang: Lang, itemId: string): Promise<Blob | undefined> {
  const rec = await get<StoredRecording>(`rec:${lang}:${itemId}`);
  return rec ? new Blob([rec.data], { type: rec.type }) : undefined;
}

/** Reviews done per local day (both languages), for the streak and weekly chart. */
export async function loadActivity(): Promise<Record<string, number>> {
  return (await get<Record<string, number>>('activity')) ?? {};
}
export async function logActivity(day: string): Promise<void> {
  const a = await loadActivity();
  a[day] = (a[day] ?? 0) + 1;
  await set('activity', a);
}
