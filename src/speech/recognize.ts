import type { Lang } from '../content/types';

const TAGS: Record<Lang, string> = { vi: 'vi-VN', zh: 'zh-CN' };
const DISABLING = new Set(['not-allowed', 'service-not-allowed', 'network', 'timeout', 'audio-capture']);
let disabled = false;

interface RecResult { transcript: string }
interface Rec {
  lang: string; maxAlternatives: number; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<RecResult>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type RecCtor = new () => Rec;

function ctor(): RecCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function recognitionAvailable(): boolean {
  return !!ctor() && navigator.onLine && !disabled;
}

export function disableRecognitionForSession(): void {
  disabled = true;
}

/** Test helper: clear the per-session "disabled" flag. */
export function resetRecognitionForTests(): void {
  disabled = false;
}

export type Listening = Promise<string[]> & { stop(): void };

/**
 * Start recognising speech. Call stop() when the user releases the button so iOS
 * finalises the result; silence after stop() counts as "no-speech", not a broken service.
 */
export function listen(lang: Lang, timeoutMs = 8000): Listening {
  let stopFn = () => {};
  const p = new Promise<string[]>((resolve, reject) => {
    const C = ctor();
    if (!C) return reject(new Error('unsupported'));
    const rec = new C();
    rec.lang = TAGS[lang];
    rec.maxAlternatives = 5;
    rec.interimResults = false;
    rec.continuous = false;
    let settled = false;
    let stopped = false;
    const fail = (code: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (DISABLING.has(code)) disableRecognitionForSession();
      try { rec.abort(); } catch { /* already stopped */ }
      reject(new Error(code));
    };
    let timer = setTimeout(() => fail('timeout'), timeoutMs);
    stopFn = () => {
      if (settled || stopped) return;
      stopped = true;
      clearTimeout(timer);
      timer = setTimeout(() => fail('no-speech'), 3000);
      try { rec.stop(); } catch { /* not started */ }
    };
    rec.onresult = (e) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const first = e.results[0];
      resolve(Array.from(first, (r) => r.transcript));
    };
    rec.onerror = (e) => fail(e.error);
    rec.onend = () => fail('no-speech');
    rec.start();
  });
  return Object.assign(p, { stop: () => stopFn() });
}
