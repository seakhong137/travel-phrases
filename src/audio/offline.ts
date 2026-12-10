import { useEffect, useState } from 'preact/hooks';
import manifest from './manifest.json';

/** Must match the runtime cache name for /audio/ in vite.config.ts, so saved files play offline. */
export const AUDIO_CACHE = 'phrase-audio';

export interface AudioStatus { saved: number; total: number; failed: number; running?: boolean }

const FILES = manifest as Record<string, string>;

export function audioUrls(): string[] {
  return Object.values(FILES).map((p) => `${import.meta.env.BASE_URL}audio/${p}`);
}

/**
 * Download every recording not yet saved into the audio cache, and drop ones
 * the manifest no longer lists (old versions). Runs separately from the app
 * update, so new screens never wait for 8 MB of audio.
 */
export async function syncOfflineAudio(onProgress?: (s: AudioStatus) => void, concurrency = 4): Promise<AudioStatus> {
  const urls = audioUrls();
  const total = urls.length;
  const cache = await caches.open(AUDIO_CACHE);
  const wanted = new Set(urls.map((u) => new URL(u, location.href).href));
  const have = new Set<string>();
  for (const req of await cache.keys()) {
    if (wanted.has(req.url)) have.add(req.url);
    else await cache.delete(req);
  }
  const todo = urls.filter((u) => !have.has(new URL(u, location.href).href));
  let saved = total - todo.length;
  let failed = 0;
  onProgress?.({ saved, total, failed, running: true });

  const worker = async () => {
    for (let u = todo.shift(); u; u = todo.shift()) {
      try {
        const res = await fetch(u);
        if (!res.ok) throw new Error(String(res.status));
        await cache.put(u, res);
        saved++;
      } catch {
        failed++;
      }
      onProgress?.({ saved, total, failed, running: true });
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  const done = { saved, total, failed };
  onProgress?.(done);
  return done;
}

// One shared download for the whole app, with listeners for the status line.
let status: AudioStatus = { saved: 0, total: audioUrls().length, failed: 0 };
let running: Promise<AudioStatus> | null = null;
const listeners = new Set<(s: AudioStatus) => void>();
const publish = (s: AudioStatus) => { status = s; listeners.forEach((l) => l(s)); };

/** Start (or join) the background download. Safe to call repeatedly. */
export function startOfflineAudio(): Promise<AudioStatus> | null {
  if (typeof caches === 'undefined' || !audioUrls().length) return null;
  if (!running) {
    running = syncOfflineAudio(publish).finally(() => { running = null; });
  }
  return running;
}

export function useOfflineAudio(): AudioStatus {
  const [s, setS] = useState(status);
  useEffect(() => { listeners.add(setS); setS(status); return () => { listeners.delete(setS); }; }, []);
  return s;
}
