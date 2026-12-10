import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { clear } from 'idb-keyval';
import { App } from '../app/App';
import { loadSettings } from '../storage/db';

beforeEach(async () => {
  await clear();
  location.hash = '';
});

test('Home shows today counts and a Start practice button', async () => {
  render(<App />);
  expect(await screen.findByText('Today: 0 reviews, 12 new')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Start practice' })).toBeTruthy();
});

test('language switch toggles and persists', async () => {
  render(<App />);
  await screen.findByText('Today: 0 reviews, 12 new');
  fireEvent.click(screen.getByRole('button', { name: /Chinese/ }));
  expect(await screen.findByText('Today: 0 reviews, 6 new')).toBeTruthy();
  await waitFor(async () => expect((await loadSettings()).lang).toBe('zh'));
});

test('bottom nav changes the hash', async () => {
  render(<App />);
  await screen.findByText(/Today:/);
  for (const [label, hash] of [['Speak', '#/speak'], ['Phrasebook', '#/phrasebook'], ['Read', '#/read'], ['Progress', '#/progress']]) {
    fireEvent.click(screen.getByRole('button', { name: label }));
    await waitFor(() => expect(location.hash).toBe(hash));
  }
});

test('Settings changes new-per-day and persists', async () => {
  location.hash = '#/settings';
  render(<App />);
  const slider = (await screen.findByLabelText('New Vietnamese phrases per day')) as HTMLInputElement;
  expect(slider.min).toBe('0');
  expect(slider.max).toBe('30');
  fireEvent.input(slider, { target: { value: '20' } });
  await waitFor(async () => expect((await loadSettings()).newPerDay.vi).toBe(20));
});
