import { set } from 'idb-keyval';
import type { Lang } from '../content/types';
import type { CardState } from '../learn/srs';
import { loadSettings, loadProgress, loadFavourites, saveSettings, type Settings } from './db';

const APP = 'travel-language-trainer';
const VERSION = 1;
const LANGS: Lang[] = ['vi', 'zh'];

interface BackupFile {
  app: string;
  version: number;
  exportedAt: string;
  settings: Omit<Settings, 'openrouterKey'>;
  progress: Record<Lang, Record<string, CardState>>;
  favourites: Record<Lang, string[]>;
}

export async function exportBackup(now: Date = new Date()): Promise<string> {
  const { openrouterKey: _secret, ...settings } = await loadSettings();
  const file: BackupFile = {
    app: APP,
    version: VERSION,
    exportedAt: now.toISOString(),
    settings,
    progress: { vi: await loadProgress('vi'), zh: await loadProgress('zh') },
    favourites: { vi: await loadFavourites('vi'), zh: await loadFavourites('zh') },
  };
  return JSON.stringify(file);
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function check(data: unknown): string | null {
  if (!isObj(data)) return 'This is not a backup file.';
  if (data.app !== APP) return 'This file is not a Travel Phrases backup.';
  if (data.version !== VERSION) return 'This backup was made by a newer version of the app.';
  const s = data.settings;
  if (!isObj(s) || (s.lang !== 'vi' && s.lang !== 'zh') || !isObj(s.newPerDay)) return 'The backup settings are damaged.';
  if (!isObj(data.progress) || !isObj(data.favourites)) return 'The backup is damaged.';
  for (const l of LANGS) {
    const p = data.progress[l];
    if (!isObj(p) || !Object.values(p).every((c) => isObj(c) && typeof c.due === 'string' && typeof c.ease === 'number')) {
      return 'The backup progress is damaged.';
    }
    const f = data.favourites[l];
    if (!Array.isArray(f) || !f.every((x) => typeof x === 'string')) return 'The backup favourites are damaged.';
  }
  return null;
}

export async function importBackup(json: string): Promise<{ ok: true } | { ok: false; error: string }> {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { ok: false, error: 'This file could not be read.' };
  }
  const problem = check(data);
  if (problem) return { ok: false, error: problem };
  const file = data as BackupFile;
  const current = await loadSettings();
  await saveSettings({ ...file.settings, openrouterKey: current.openrouterKey });
  for (const l of LANGS) {
    await set(`progress:${l}`, file.progress[l]);
    await set(`fav:${l}`, file.favourites[l]);
  }
  return { ok: true };
}
