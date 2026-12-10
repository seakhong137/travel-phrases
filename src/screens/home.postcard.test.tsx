import { render, screen, fireEvent, waitFor, within } from '@testing-library/preact';
import { clear } from 'idb-keyval';
import type { Item } from '../content/types';

const played = vi.hoisted(() => [] as string[]);
vi.mock('../audio/speak', () => ({
  playItem: vi.fn(async (item: Item) => { played.push(item.id); return 'file'; }),
  speakText: vi.fn(async () => 'tts'),
}));

import { App } from '../app/App';

beforeEach(async () => { await clear(); played.length = 0; location.hash = ''; });

test('Home names the trip and follows the language', async () => {
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Your trip to Vietnam' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Chinese/ }));
  expect(await screen.findByRole('heading', { name: 'Your trip to China' })).toBeTruthy();
});

test('a situation tile opens the phrasebook on that topic', async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: /Food & drink/ }));
  await waitFor(() => expect(location.hash).toBe('#/phrasebook?topic=food'));
  expect(await screen.findByText(/Cho tôi xem thực đơn/)).toBeTruthy();
  expect(screen.getByRole('button', { name: /Food & drink/ }).className).toContain('on');
});

test('Home has eight situation tiles', async () => {
  render(<App />);
  const tiles = await screen.findByRole('group', { name: 'Situations' });
  expect(within(tiles).getAllByRole('button')).toHaveLength(8);
});

test('phrase of the day plays', async () => {
  render(<App />);
  const card = await screen.findByRole('region', { name: 'Phrase of the day' });
  fireEvent.click(within(card).getByRole('button', { name: 'Play phrase of the day' }));
  await waitFor(() => expect(played).toHaveLength(1));
});

test('bottom nav has a Home button', async () => {
  location.hash = '#/read';
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Home' }));
  await waitFor(() => expect(location.hash).toBe(''));
});
