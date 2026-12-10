import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { clear } from 'idb-keyval';
import type { Item } from '../content/types';

const calls = vi.hoisted(() => [] as [string, boolean | undefined][]);
vi.mock('../audio/speak', () => ({
  playItem: vi.fn(async (item: Item, slow?: boolean) => { calls.push([item.id, slow]); return 'file'; }),
  speakText: vi.fn(async () => 'tts'),
}));

import { App } from '../app/App';
import { SpeakCard } from './SpeakCard';
import { getItem } from '../content/index';

beforeEach(async () => { await clear(); calls.length = 0; location.hash = ''; });

test('SpeakCard has a Play slowly button', async () => {
  render(<SpeakCard item={getItem('vi', 'vi-phrase-001')!} onResult={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Play slowly' }));
  await waitFor(() => expect(calls).toContainEqual(['vi-phrase-001', true]));
});

test('Practice card has a Play slowly button', async () => {
  location.hash = '#/practice';
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Play slowly' }));
  await waitFor(() => expect(calls).toContainEqual(['vi-phrase-001', true]));
});

test('Phrasebook Show view has a Play slowly button', async () => {
  location.hash = '#/phrasebook';
  render(<App />);
  fireEvent.input(await screen.findByRole('searchbox'), { target: { value: 'toilet' } });
  fireEvent.click(await screen.findByText('Nhà vệ sinh ở đâu?'));
  fireEvent.click(screen.getByRole('button', { name: 'Play slowly' }));
  await waitFor(() => expect(calls.some(([, s]) => s === true)).toBe(true));
});
