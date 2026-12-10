import { render, screen, fireEvent } from '@testing-library/preact';
import { clear } from 'idb-keyval';
import { App } from '../app/App';

const store = new Map<string, Response>();
beforeEach(async () => {
  await clear();
  store.clear();
  vi.stubGlobal('caches', {
    open: async () => ({
      keys: async () => [...store.keys()].map((u) => new Request(u)),
      put: async (u: string, r: Response) => { store.set(new URL(u, location.href).href, r); },
      delete: async (r: Request) => store.delete(r.url),
    }),
  });
  vi.stubGlobal('fetch', vi.fn(async () => new Response('mp3')));
});
afterEach(() => vi.unstubAllGlobals());

test('the app saves all recordings in the background and Settings says so', async () => {
  location.hash = '#/settings';
  render(<App />);
  expect(await screen.findByText(/All 696 recordings saved for offline/, {}, { timeout: 5000 })).toBeTruthy();
  expect(store.size).toBe(696);
});

test('Settings offers to save the rest when some downloads failed', async () => {
  let fail = true;
  vi.stubGlobal('fetch', vi.fn(async () => (fail ? new Response('', { status: 500 }) : new Response('mp3'))));
  location.hash = '#/settings';
  render(<App />);
  const btn = await screen.findByRole('button', { name: 'Save the rest now' }, { timeout: 5000 });
  expect(screen.getByText(/0 of 696 recordings saved for offline/)).toBeTruthy();
  fail = false;
  fireEvent.click(btn);
  expect(await screen.findByText(/All 696 recordings saved/, {}, { timeout: 5000 })).toBeTruthy();
});
