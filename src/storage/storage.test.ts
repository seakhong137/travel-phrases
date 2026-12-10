import { clear } from 'idb-keyval';
import {
  loadSettings, saveSettings, loadProgress, saveCardState, loadFavourites,
  toggleFavourite, saveRecording, loadRecording,
} from './db';
import { exportBackup, importBackup } from './backup';
import { newCard } from '../learn/srs';

const T = '2026-12-10';
beforeEach(async () => { await clear(); });

test('loadSettings returns defaults when empty', async () => {
  expect(await loadSettings()).toEqual({ lang: 'vi', newPerDay: { vi: 12, zh: 6 } });
});
test('card state round-trips', async () => {
  await saveCardState('vi', 'vi-phrase-001', newCard(T));
  expect(await loadProgress('vi')).toEqual({ 'vi-phrase-001': newCard(T) });
  expect(await loadProgress('zh')).toEqual({});
});
test('toggleFavourite adds then removes', async () => {
  expect(await toggleFavourite('zh', 'zh-phrase-001')).toEqual(['zh-phrase-001']);
  expect(await toggleFavourite('zh', 'zh-phrase-001')).toEqual([]);
  expect(await loadFavourites('zh')).toEqual([]);
});
test('recordings round-trip', async () => {
  await saveRecording('vi', 'vi-phrase-001', new Blob(['abc'], { type: 'audio/mp4' }));
  const b = await loadRecording('vi', 'vi-phrase-001');
  expect(b?.size).toBe(3);
  expect(await loadRecording('vi', 'vi-phrase-002')).toBeUndefined();
});
test('export → clear → import restores everything', async () => {
  await saveSettings({ lang: 'zh', newPerDay: { vi: 10, zh: 8 } });
  await saveCardState('vi', 'vi-phrase-001', newCard(T));
  await toggleFavourite('vi', 'vi-phrase-002');
  const json = await exportBackup(new Date(2026, 11, 10));
  await clear();
  expect(await importBackup(json)).toEqual({ ok: true });
  expect(await loadSettings()).toEqual({ lang: 'zh', newPerDay: { vi: 10, zh: 8 } });
  expect(Object.keys(await loadProgress('vi'))).toEqual(['vi-phrase-001']);
  expect(await loadFavourites('vi')).toEqual(['vi-phrase-002']);
});
test('exported JSON never contains the OpenRouter key; import keeps the existing key', async () => {
  await saveSettings({ lang: 'vi', newPerDay: { vi: 12, zh: 6 }, openrouterKey: 'sk-or-secret' });
  const json = await exportBackup();
  expect(json).not.toContain('sk-or-secret');
  expect(json).not.toContain('openrouterKey');
  await importBackup(json);
  expect((await loadSettings()).openrouterKey).toBe('sk-or-secret');
});
describe('import rejects bad files and leaves progress unchanged', () => {
  const good = async () => JSON.parse(await exportBackup());
  test.each([
    ['invalid JSON', async () => '{not json'],
    ['other app', async () => JSON.stringify({ ...(await good()), app: 'other' })],
    ['newer version', async () => JSON.stringify({ ...(await good()), version: 2 })],
    ['bad progress', async () => JSON.stringify({ ...(await good()), progress: { vi: 'x', zh: {} } })],
  ])('%s', async (_name, make) => {
    const file = await make();
    await saveCardState('vi', 'vi-phrase-009', newCard(T));
    const res = await importBackup(file);
    expect(res.ok).toBe(false);
    expect(Object.keys(await loadProgress('vi'))).toEqual(['vi-phrase-009']);
  });
});
