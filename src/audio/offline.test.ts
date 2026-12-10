import { syncOfflineAudio, audioUrls, AUDIO_CACHE } from './offline';

vi.mock('./manifest.json', () => ({
  default: { 'vi-a': 'vi/a.mp3?v=1', 'vi-b': 'vi/b.mp3?v=1', 'zh-c': 'zh/c.mp3?v=2' },
}));

// Minimal Cache API stand-in keyed by URL.
function fakeCaches() {
  const stores = new Map<string, Map<string, Response>>();
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name)!;
    return {
      keys: async () => [...m.keys()].map((u) => new Request(u)),
      put: async (req: string, res: Response) => { m.set(new URL(req, location.href).href, res); },
      delete: async (req: Request) => m.delete(req.url),
    };
  };
  return { stores, api: { open } };
}

const abs = (p: string) => new URL(p, location.href).href;

let fc: ReturnType<typeof fakeCaches>;
let fetched: string[];
beforeEach(() => {
  fc = fakeCaches();
  vi.stubGlobal('caches', fc.api);
  fetched = [];
  vi.stubGlobal('fetch', vi.fn(async (u: string) => {
    fetched.push(u);
    return u.includes('c.mp3') && (globalThis as Record<string, unknown>).__failC
      ? new Response('', { status: 404 }) : new Response('mp3');
  }));
  delete (globalThis as Record<string, unknown>).__failC;
});
afterEach(() => vi.unstubAllGlobals());

test('audioUrls lists every recorded file under the app base', () => {
  expect(audioUrls()).toEqual(['/audio/vi/a.mp3?v=1', '/audio/vi/b.mp3?v=1', '/audio/zh/c.mp3?v=2']);
});

test('saves every missing file and reports progress', async () => {
  const seen: number[] = [];
  const r = await syncOfflineAudio((s) => seen.push(s.saved));
  expect(r).toEqual({ saved: 3, total: 3, failed: 0 });
  expect(fc.stores.get(AUDIO_CACHE)!.size).toBe(3);
  expect(seen.at(-1)).toBe(3);
});

test('skips files already saved', async () => {
  await syncOfflineAudio();
  fetched.length = 0;
  const r = await syncOfflineAudio();
  expect(fetched).toEqual([]);
  expect(r.saved).toBe(3);
});

test('removes outdated recordings no longer listed', async () => {
  const cache = await fc.api.open(AUDIO_CACHE);
  await cache.put('/audio/vi/a.mp3?v=0', new Response('old'));
  await syncOfflineAudio();
  expect([...fc.stores.get(AUDIO_CACHE)!.keys()]).not.toContain(abs('/audio/vi/a.mp3?v=0'));
});

test('a failed download is counted and not saved', async () => {
  (globalThis as Record<string, unknown>).__failC = true;
  const r = await syncOfflineAudio();
  expect(r).toEqual({ saved: 2, total: 3, failed: 1 });
});
