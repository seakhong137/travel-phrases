import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { clear } from 'idb-keyval';
import { App } from './App';
import { loadSettings, saveSettings, DEFAULT_SETTINGS } from '../storage/db';

const root = document.documentElement;
beforeEach(async () => { await clear(); localStorage.clear(); delete root.dataset.theme; location.hash = '#/settings'; });

test('Settings offers Automatic, Light and Dark, defaulting to Automatic', async () => {
  render(<App />);
  const auto = await screen.findByRole('button', { name: 'Automatic' });
  expect(auto.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByRole('button', { name: 'Light' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Dark' })).toBeTruthy();
  expect(root.dataset.theme).toBeUndefined();
});

test('choosing Dark applies it at once, remembers it, and Automatic undoes it', async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Dark' }));
  await waitFor(() => expect(root.dataset.theme).toBe('dark'));
  expect(localStorage.getItem('theme')).toBe('dark');
  await waitFor(async () => expect((await loadSettings()).theme).toBe('dark'));
  fireEvent.click(screen.getByRole('button', { name: 'Automatic' }));
  await waitFor(() => expect(root.dataset.theme).toBeUndefined());
  expect(localStorage.getItem('theme')).toBeNull();
});

test('a saved Light theme is applied when the app opens', async () => {
  await saveSettings({ ...DEFAULT_SETTINGS, theme: 'light' });
  location.hash = '';
  render(<App />);
  await waitFor(() => expect(root.dataset.theme).toBe('light'));
});

test('Settings shows which version of the app is running', async () => {
  render(<App />);
  expect(await screen.findByText(/^Version \d{1,2} [A-Z][a-z]{2} \d{4}, \d{2}:\d{2}$/)).toBeTruthy();
});
