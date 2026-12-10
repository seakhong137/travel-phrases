import type { Lang } from '../content/types';

const TAGS: Record<Lang, string> = { vi: 'vi-VN', zh: 'zh-CN' };
const DISABLING = new Set(['not-allowed', 'service-not-allowed', 'network', 'timeout']);
let disabled = false;

interface RecResult { transcript: string }
interface Rec {
  lang: string; maxAlternatives: number; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<RecResult>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; abort(): void;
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

export function listen(lang: Lang, timeoutMs = 8000): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const C = ctor();
    if (!C) return reject(new Error('unsupported'));
    const rec = new C();
    rec.lang = TAGS[lang];
    rec.maxAlternatives = 5;
    rec.interimResults = false;
    rec.continuous = false;
    let settled = false;
    const fail = (code: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (DISABLING.has(code)) disableRecognitionForSession();
      try { rec.abort(); } catch { /* already stopped */ }
      reject(new Error(code));
    };
    const timer = setTimeout(() => fail('timeout'), timeoutMs);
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
}
