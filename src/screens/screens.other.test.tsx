import { render, screen, fireEvent, waitFor, within } from '@testing-library/preact';
import { clear } from 'idb-keyval';
import type { Item } from '../content/types';

const mocks = vi.hoisted(() => ({ result: 'tts' as string, played: [] as string[] }));
vi.mock('../audio/speak', () => ({
  playItem: vi.fn(async (item: Item) => { mocks.played.push(item.id); return mocks.result; }),
  speakText: vi.fn(async () => 'tts'),
}));

import { App } from '../app/App';
import { loadFavourites, saveCardState, saveSettings, loadProgress, loadActivity } from '../storage/db';
import { newCard } from '../learn/srs';
import { todayLocal } from '../learn/date';

const setOnline = (v: boolean) => Object.defineProperty(navigator, 'onLine', { value: v, configurable: true });

beforeEach(async () => {
  await clear();
  location.hash = '';
  mocks.result = 'tts';
  mocks.played.length = 0;
  setOnline(true);
});

const open = async (hash: string) => {
  location.hash = hash;
  render(<App />);
};

test('Phrasebook search finds the toilet phrase', async () => {
  await open('#/phrasebook');
  fireEvent.input(await screen.findByRole('searchbox'), { target: { value: 'toilet' } });
  expect(await screen.findByText('Nhà vệ sinh ở đâu?')).toBeTruthy();
});

test('Phrasebook browse by situation', async () => {
  await open('#/phrasebook');
  fireEvent.click(await screen.findByRole('button', { name: /Emergency/ }));
  expect(await screen.findByText('Cứu tôi với!')).toBeTruthy();
});

test('star toggles a favourite and the Favourites filter shows it', async () => {
  await open('#/phrasebook');
  fireEvent.click(await screen.findByRole('button', { name: /Greetings/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'Favourite Xin chào' }));
  await waitFor(async () => expect(await loadFavourites('vi')).toEqual(['vi-phrase-001']));
  fireEvent.click(screen.getByRole('button', { name: 'Favourites' }));
  expect(await screen.findByText('Xin chào')).toBeTruthy();
  expect(screen.queryByText('Cảm ơn')).toBeNull();
});

test('tapping a phrase opens the big Show view with play', async () => {
  await open('#/phrasebook');
  fireEvent.input(await screen.findByRole('searchbox'), { target: { value: 'thank you very much' } });
  fireEvent.click(await screen.findByText('Cảm ơn nhiều'));
  const big = await screen.findByTestId('show-text');
  expect(big.textContent).toBe('Cảm ơn nhiều');
  expect(big.className).toContain('show');
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  await waitFor(() => expect(mocks.played).toContain('vi-phrase-011'));
});

test('Phrasebook works offline', async () => {
  setOnline(false);
  await open('#/phrasebook');
  fireEvent.input(await screen.findByRole('searchbox'), { target: { value: 'toilet' } });
  fireEvent.click(await screen.findByText('Nhà vệ sinh ở đâu?'));
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  await waitFor(() => expect(mocks.played.length).toBe(1));
});

test('no-voice shows install instructions', async () => {
  mocks.result = 'no-voice';
  await saveSettings({ lang: 'zh', newPerDay: { vi: 12, zh: 6 } });
  await open('#/phrasebook');
  fireEvent.input(await screen.findByRole('searchbox'), { target: { value: 'thank you' } });
  fireEvent.click((await screen.findAllByText('谢谢'))[0]);
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  expect(await screen.findByText('No Chinese voice installed — Settings › Accessibility › Spoken Content › Voices › Chinese')).toBeTruthy();
});

test('Read (vi) shows six tones and the letter guide', async () => {
  await open('#/read');
  for (const t of ['ma', 'mà', 'má', 'mả', 'mã', 'mạ']) expect(await screen.findByText(t)).toBeTruthy();
  expect(screen.getAllByRole('button', { name: /^Play tone/ }).length).toBe(6);
  expect(screen.getByText('nh')).toBeTruthy();
  expect(screen.getByText('Lối ra')).toBeTruthy();
});

test('Read (zh) character cards reveal pinyin and meaning on tap', async () => {
  await saveSettings({ lang: 'zh', newPerDay: { vi: 12, zh: 6 } });
  await open('#/read');
  const card = await screen.findByRole('button', { name: '出口' });
  expect(screen.queryByText('chū kǒu')).toBeNull();
  fireEvent.click(card);
  expect(await screen.findByText('chū kǒu')).toBeTruthy();
  expect(screen.getByText('Exit')).toBeTruthy();
});

test('Progress shows learned, due and weak counts', async () => {
  const T = todayLocal();
  await saveCardState('vi', 'vi-phrase-001', { ...newCard(T), reps: 2, due: T });
  await saveCardState('vi', 'vi-phrase-002', { ...newCard(T), reps: 0, lapses: 3, due: T });
  await open('#/progress');
  expect(await screen.findByLabelText('Learned: 1')).toBeTruthy();
  expect(screen.getByLabelText('Due today: 2')).toBeTruthy();
  expect(screen.getByLabelText('Needs work: 1')).toBeTruthy();
  expect(screen.getByText(/1 of 341/)).toBeTruthy();
  // The weak phrase is listed so you can go over it.
  const weak = screen.getByRole('region', { name: 'Needs work' });
  expect(within(weak).getByText('Cảm ơn')).toBeTruthy();
});

test('Progress shows each topic with learned out of total', async () => {
  const T = todayLocal();
  await saveCardState('vi', 'vi-phrase-001', { ...newCard(T), reps: 2, due: T });
  await open('#/progress');
  const topics = await screen.findByRole('region', { name: 'By topic' });
  expect(within(topics).getAllByRole('listitem')).toHaveLength(8);
  expect(within(topics).getByLabelText(/Greetings: 1 of \d+ learned/)).toBeTruthy();
});

test('practising records today in the streak', async () => {
  await open('#/practice');
  fireEvent.click(await screen.findByRole('button', { name: 'Show meaning' }));
  fireEvent.click(screen.getByRole('button', { name: 'Good' }));
  await waitFor(async () => expect((await loadActivity())[todayLocal()]).toBe(1));
  location.hash = '#/progress';
  expect(await screen.findByText('1-day streak')).toBeTruthy();
});

test('Progress import shows errors and success', async () => {
  await open('#/progress');
  const input = (await screen.findByLabelText('Restore from a backup file')) as HTMLInputElement;
  const bad = new File(['nope'], 'b.json', { type: 'application/json' });
  fireEvent.change(input, { target: { files: [bad] } });
  expect(await screen.findByText('This file could not be read.')).toBeTruthy();
  const good = new File([JSON.stringify({
    app: 'travel-language-trainer', version: 1, exportedAt: '', settings: { lang: 'vi', newPerDay: { vi: 12, zh: 6 } },
    progress: { vi: { 'vi-phrase-005': newCard('2026-12-10') }, zh: {} }, favourites: { vi: [], zh: [] },
  })], 'g.json', { type: 'application/json' });
  fireEvent.change(input, { target: { files: [good] } });
  expect(await screen.findByText('Progress restored')).toBeTruthy();
  expect(Object.keys(await loadProgress('vi'))).toEqual(['vi-phrase-005']);
});

test('Progress export offers a dated backup file', async () => {
  (URL as unknown as { createObjectURL: () => string }).createObjectURL = () => 'blob:x';
  await open('#/progress');
  const btn = await screen.findByRole('button', { name: 'Save a backup' });
  const clicks: string[] = [];
  HTMLAnchorElement.prototype.click = function () { clicks.push(this.download); };
  fireEvent.click(btn);
  await waitFor(() => expect(clicks[0]).toBe(`travel-phrases-backup-${todayLocal()}.json`));
});
