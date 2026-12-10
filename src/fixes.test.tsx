// Tests for the final-review findings.
import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { clear } from 'idb-keyval';
import type { Item } from './content/types';

const mocks = vi.hoisted(() => ({
  available: true,
  heard: ['xin chào'] as string[],
  startError: null as Error | null,
  stops: 0,
}));
vi.mock('./audio/speak', () => ({
  playItem: vi.fn(async () => 'tts'),
  speakText: vi.fn(async () => 'tts'),
}));
vi.mock('./speech/recognize', () => ({
  recognitionAvailable: () => mocks.available,
  listen: vi.fn(() => Object.assign(Promise.resolve(mocks.heard), { stop: () => { mocks.stops += 1; } })),
}));
vi.mock('./speech/recorder', () => ({
  createRecorder: () => ({
    start: async () => { if (mocks.startError) throw mocks.startError; },
    stop: async () => new Blob(['x'], { type: 'audio/mp4' }),
  }),
}));

import { App } from './app/App';
import { SpeakCard } from './screens/SpeakCard';
import { buildSession } from './learn/session';
import { newCard } from './learn/srs';
import { matchSpeech } from './speech/match';
import { todayLocal, addDays } from './learn/date';
import { getItem } from './content/index';
import { saveCardState, saveSettings } from './storage/db';
import zh from './content/zh.json';
import viJson from './content/vi.json';

beforeEach(async () => {
  await clear();
  location.hash = '';
  mocks.available = true;
  mocks.heard = ['xin chào'];
  mocks.startError = null;
  mocks.stops = 0;
});

const hold = async () => {
  const mic = await screen.findByRole('button', { name: 'Hold to speak' });
  fireEvent.pointerDown(mic);
  await new Promise((r) => setTimeout(r, 0));
  fireEvent.pointerUp(mic);
};

test('#1 mic denied in Practice still lets you rate the speaking card and move on', async () => {
  const T = todayLocal();
  for (let n = 1; n <= 3; n++) {
    await saveCardState('vi', `vi-phrase-00${n}`, { ...newCard(T), reps: 1, intervalDays: 1, due: addDays(T, -1) });
  }
  await saveSettings({ lang: 'vi', newPerDay: { vi: 0, zh: 0 } });
  mocks.startError = new Error('mic-denied');
  location.hash = '#/practice';
  render(<App />);
  for (let k = 0; k < 2; k++) {
    fireEvent.click(await screen.findByRole('button', { name: 'Show meaning' }));
    fireEvent.click(screen.getByRole('button', { name: 'Good' }));
  }
  await hold();
  fireEvent.click(await screen.findByRole('button', { name: 'Sounded right' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Next' }));
  expect(await screen.findByText('Done for today')).toBeTruthy();
});

test('#2 new-card limit is per day, not per session', () => {
  const T = '2026-12-10';
  const items: Item[] = Array.from({ length: 10 }, (_, i) => ({
    id: `vi-phrase-${i + 1}`, lang: 'vi', kind: 'phrase', text: `t${i}`, meaning: 'm',
    situation: 'greetings', priority: i + 1, checked: false,
  }));
  const states = {
    'vi-phrase-1': { ...newCard(T), reps: 1, due: '2026-12-11' },
    'vi-phrase-2': { ...newCard(T), reps: 1, due: '2026-12-11' },
    'vi-phrase-3': { ...newCard('2026-12-09'), reps: 1, due: '2026-12-11' },
  };
  expect(newCard(T).introduced).toBe(T);
  expect(buildSession(items, states, T, 3).filter((c) => c.isNew).length).toBe(1);
  expect(buildSession(items, states, '2026-12-11', 3).filter((c) => c.isNew).length).toBe(3);
});

test('#3 digits from the recogniser are "unsure", not a fail', () => {
  expect(matchSpeech('mười lăm', ['15'], 'vi')).toEqual({ pass: false, heard: '15', unsure: true });
  expect(matchSpeech('一百块', ['100块'], 'zh').unsure).toBe(true);
  expect(matchSpeech('Cảm ơn', ['cam on'], 'vi').unsure).toBeFalsy();
});

test('#3 an unsure number result falls back to self-rating', async () => {
  mocks.heard = ['15'];
  const onResult = vi.fn();
  render(<SpeakCard item={getItem('vi', 'vi-phrase-132')!} onResult={onResult} />);
  await hold();
  expect(await screen.findByRole('button', { name: 'Sounded right' })).toBeTruthy();
  expect(onResult).not.toHaveBeenCalled();
});

test('#4 releasing the button stops recognition', async () => {
  render(<SpeakCard item={getItem('vi', 'vi-phrase-001')!} onResult={() => {}} />);
  await hold();
  await screen.findByText('Understood ✓');
  expect(mocks.stops).toBe(1);
});

test('#5 restoring a backup refreshes the settings in memory', async () => {
  location.hash = '#/progress';
  render(<App />);
  const input = (await screen.findByLabelText('Restore from a backup file')) as HTMLInputElement;
  const file = new File([JSON.stringify({
    app: 'travel-language-trainer', version: 1, exportedAt: '',
    settings: { lang: 'zh', newPerDay: { vi: 12, zh: 4 } },
    progress: { vi: {}, zh: {} }, favourites: { vi: [], zh: [] },
  })], 'b.json', { type: 'application/json' });
  fireEvent.change(input, { target: { files: [file] } });
  await screen.findByText('Progress restored');
  location.hash = '';
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  expect(await screen.findByText('Today: 0 reviews, 4 new')).toBeTruthy();
});

test('#6 reviewed phrasing', () => {
  const zt = (zh as Item[]).map((i) => i.text);
  for (const good of ['这是用什么做的？', '我在这里待一个星期', '有两个人的位子吗？', '是正品吗？', '可以给我小票吗？']) expect(zt).toContain(good);
  for (const bad of ['这是什么做的？', '我在这里一个星期', '有两个人的桌子吗？', '是真的吗？', '可以开发票吗？']) expect(zt).not.toContain(bad);
  const vt = (viJson as Item[]).map((i) => i.text);
  expect(vt).toContain('Khuyến mại');
  expect(vt).toContain('Tôi đổi phòng được không?');
});
