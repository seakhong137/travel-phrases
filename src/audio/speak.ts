import type { Item, Lang } from '../content/types';
import manifest from './manifest.json';

const FILES = manifest as Record<string, string>;
const TAGS: Record<Lang, string> = { vi: 'vi-VN', zh: 'zh-CN' };

export function pickVoice(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | undefined {
  const norm = (l: string) => l.replace('_', '-').toLowerCase();
  let matches: SpeechSynthesisVoice[];
  if (lang === 'vi') {
    matches = voices.filter((v) => norm(v.lang).startsWith('vi'));
  } else {
    matches = voices.filter((v) => norm(v.lang) === 'zh-cn');
    if (!matches.length) {
      matches = voices.filter((v) => norm(v.lang).startsWith('zh') && !/zh-(hk|tw)/.test(norm(v.lang)));
    }
  }
  return matches.find((v) => /enhanced|premium/i.test(v.name)) ?? matches[0];
}

/** iOS fills the voice list asynchronously; wait for it (up to timeoutMs). */
export function waitForVoices(timeoutMs = 2000): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  if (!synth) return Promise.resolve([]);
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      synth.removeEventListener('voiceschanged', done);
      resolve(synth.getVoices());
    };
    const timer = setTimeout(done, timeoutMs);
    synth.addEventListener('voiceschanged', done);
  });
}

function playFile(path: string, rate: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(`${import.meta.env.BASE_URL}audio/${path}`);
    audio.playbackRate = rate;
    (audio as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = true;
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error('audio-file'));
    audio.play().catch(reject);
  });
}

async function speak(text: string, lang: Lang, rate: number): Promise<'tts' | 'no-voice'> {
  const voice = pickVoice(await waitForVoices(), lang);
  if (!voice) return 'no-voice';
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = TAGS[lang];
  u.rate = rate;
  await new Promise<void>((resolve) => {
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
  return 'tts';
}

/** Play a phrase: the recorded file if there is one, else the phone's voice. */
export async function playItem(item: Item, slow = false): Promise<'file' | 'tts' | 'no-voice'> {
  const file = FILES[item.id];
  if (file) {
    try {
      await playFile(file, slow ? 0.7 : 1);
      return 'file';
    } catch {
      // fall through to the phone's voice
    }
  }
  return speak(item.text, item.lang, slow ? 0.6 : 0.9);
}

/** Speak any text (tone examples, AI replies) with the phone's voice. */
export function speakText(text: string, lang: Lang, rate = 0.9): Promise<'tts' | 'no-voice'> {
  return speak(text, lang, rate);
}
