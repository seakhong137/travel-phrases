import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { clear } from 'idb-keyval';
import type { Item } from '../content/types';

const mocks = vi.hoisted(() => ({
  available: true,
  heard: ['xin chào'] as string[],
  startError: null as Error | null,
  played: [] as string[],
}));
vi.mock('../audio/speak', () => ({
  playItem: vi.fn(async (item: Item) => { mocks.played.push(item.id); return 'tts'; }),
  speakText: vi.fn(async () => 'tts'),
}));
vi.mock('../speech/recognize', () => ({
  recognitionAvailable: () => mocks.available,
  listen: vi.fn(async () => mocks.heard),
}));
vi.mock('../speech/recorder', () => ({
  createRecorder: () => ({
    start: async () => { if (mocks.startError) throw mocks.startError; },
    stop: async () => new Blob(['x'], { type: 'audio/mp4' }),
  }),
}));

import { App } from '../app/App';
import { SpeakCard } from './SpeakCard';
import { loadProgress, saveCardState } from '../storage/db';
import { newCard } from '../learn/srs';
import { todayLocal, addDays } from '../learn/date';
import { getItem } from '../content/index';

const xinChao: Item = getItem('vi', 'vi-phrase-001')!;

beforeEach(async () => {
  await clear();
  location.hash = '';
  mocks.available = true;
  mocks.heard = ['xin chào'];
  mocks.startError = null;
  mocks.played.length = 0;
});

const hold = async (label = 'Hold to speak') => {
  const mic = await screen.findByRole('button', { name: label });
  fireEvent.pointerDown(mic);
  await new Promise((r) => setTimeout(r, 0));
  fireEvent.pointerUp(mic);
};

test('Practice shows a card, reveals meaning, rates it and records progress', async () => {
  location.hash = '#/practice';
  render(<App />);
  expect(await screen.findByText(xinChao.text)).toBeTruthy();
  expect(screen.queryByText(xinChao.meaning)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Show meaning' }));
  expect(screen.getByText(xinChao.meaning)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Good' }));
  await waitFor(async () => expect((await loadProgress('vi'))['vi-phrase-001']?.reps).toBe(1));
});

test('Practice re-queues Again cards and finishes with Done for today', async () => {
  location.hash = '#/practice';
  // limit to 1 new card per day
  const { saveSettings } = await import('../storage/db');
  await saveSettings({ lang: 'vi', newPerDay: { vi: 1, zh: 6 } });
  render(<App />);
  await screen.findByText(xinChao.text);
  fireEvent.click(screen.getByRole('button', { name: 'Show meaning' }));
  fireEvent.click(screen.getByRole('button', { name: 'Again' }));
  expect(await screen.findByText(xinChao.text)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Show meaning' }));
  fireEvent.click(screen.getByRole('button', { name: 'Good' }));
  expect(await screen.findByText('Done for today')).toBeTruthy();
});

test('Practice shows zh romanization', async () => {
  const { saveSettings } = await import('../storage/db');
  await saveSettings({ lang: 'zh', newPerDay: { vi: 12, zh: 6 } });
  location.hash = '#/practice';
  render(<App />);
  expect(await screen.findByText('nǐ hǎo')).toBeTruthy();
});

test('SpeakCard with recognition: pass shows Understood', async () => {
  const onResult = vi.fn();
  render(<SpeakCard item={xinChao} onResult={onResult} />);
  await hold();
  expect(await screen.findByText('Understood ✓')).toBeTruthy();
  expect(onResult).toHaveBeenCalledWith(true);
  expect(screen.getByRole('button', { name: 'Play mine' })).toBeTruthy();
});

test('SpeakCard with recognition: fail shows what was heard', async () => {
  mocks.heard = ['xin chao'];
  const onResult = vi.fn();
  render(<SpeakCard item={xinChao} onResult={onResult} />);
  await hold();
  expect(await screen.findByText('Heard: xin chao')).toBeTruthy();
  expect(onResult).toHaveBeenCalledWith(false);
});

test('SpeakCard without recognition offers compare and self-rating', async () => {
  mocks.available = false;
  const onResult = vi.fn();
  render(<SpeakCard item={xinChao} onResult={onResult} />);
  await hold();
  expect(await screen.findByRole('button', { name: 'Play mine' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Play original' })).toBeTruthy();
  expect(screen.queryByText('Understood ✓')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Not yet' }));
  expect(onResult).toHaveBeenCalledWith(false);
});

test('SpeakCard mic denied shows the Settings hint and Play original still works', async () => {
  mocks.startError = new Error('mic-denied');
  render(<SpeakCard item={xinChao} onResult={() => {}} />);
  await hold();
  expect(await screen.findByText('Microphone access is off — enable it in Settings › Safari › Microphone')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Play original' }));
  await waitFor(() => expect(mocks.played).toContain('vi-phrase-001'));
});

test('Practice speak turn rates a failed attempt as Again', async () => {
  const T = todayLocal();
  const yesterday = addDays(T, -1);
  for (let n = 1; n <= 3; n++) {
    await saveCardState('vi', `vi-phrase-00${n}`, { ...newCard(T), reps: 1, intervalDays: 1, due: yesterday });
  }
  const { saveSettings } = await import('../storage/db');
  await saveSettings({ lang: 'vi', newPerDay: { vi: 0, zh: 0 } });
  mocks.heard = ['sai'];
  location.hash = '#/practice';
  render(<App />);
  for (let k = 0; k < 2; k++) {
    await screen.findByRole('button', { name: 'Show meaning' });
    fireEvent.click(screen.getByRole('button', { name: 'Show meaning' }));
    fireEvent.click(screen.getByRole('button', { name: 'Good' }));
  }
  await hold();
  await screen.findByText('Heard: sai');
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await waitFor(async () => expect((await loadProgress('vi'))['vi-phrase-003']?.lapses).toBe(1));
});

test('Speak screen filters phrases by situation', async () => {
  location.hash = '#/speak';
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: /Food & drink/ }));
  expect(await screen.findByText(/Cho tôi xem thực đơn/)).toBeTruthy();
});
