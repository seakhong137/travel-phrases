import type { Item } from '../content/types';

const voice = (name: string, lang: string) => ({ name, lang, default: false, localService: true, voiceURI: name }) as SpeechSynthesisVoice;
const item = (id: string, lang: 'vi' | 'zh' = 'vi'): Item => ({
  id, lang, kind: 'phrase', text: lang === 'vi' ? 'Xin chào' : '你好', meaning: 'Hello',
  situation: 'greetings', priority: 1, checked: false,
});

let voices: SpeechSynthesisVoice[] = [];
const spoken: SpeechSynthesisUtterance[] = [];
const played: string[] = [];

beforeEach(() => {
  vi.resetModules();
  voices = [];
  spoken.length = 0;
  played.length = 0;
  const synth = Object.assign(new EventTarget(), {
    getVoices: () => voices,
    speak: (u: SpeechSynthesisUtterance) => { spoken.push(u); setTimeout(() => (u as unknown as { onend?: () => void }).onend?.(), 0); },
    cancel: () => {},
  });
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance = class {
    text: string; lang = ''; rate = 1; voice: SpeechSynthesisVoice | null = null; onend?: () => void; onerror?: () => void;
    constructor(t: string) { this.text = t; }
  };
  (window as unknown as Record<string, unknown>).Audio = class {
    src: string; onended?: () => void; playbackRate = 1; preservesPitch = false;
    constructor(src: string) { this.src = src; }
    play() { played.push(`${this.src}@${this.playbackRate}`); setTimeout(() => this.onended?.(), 0); return Promise.resolve(); }
  };
});
afterEach(() => vi.useRealTimers());

test('pickVoice prefers Enhanced, picks zh-CN over zh-TW, undefined when none', async () => {
  const { pickVoice } = await import('./speak');
  expect(pickVoice([voice('Linh', 'vi-VN'), voice('Linh (Enhanced)', 'vi-VN')], 'vi')?.name).toBe('Linh (Enhanced)');
  expect(pickVoice([voice('Meijia', 'zh-TW'), voice('Tingting', 'zh-CN')], 'zh')?.name).toBe('Tingting');
  expect(pickVoice([voice('Sinji', 'zh-HK'), voice('Meijia', 'zh-TW')], 'zh')).toBeUndefined();
  expect(pickVoice([voice('Samantha', 'en-US')], 'vi')).toBeUndefined();
});
test('waitForVoices resolves on a later voiceschanged', async () => {
  const { waitForVoices } = await import('./speak');
  const p = waitForVoices();
  voices = [voice('Linh', 'vi-VN')];
  window.speechSynthesis.dispatchEvent(new Event('voiceschanged'));
  expect((await p).length).toBe(1);
});
test('waitForVoices gives [] after 2000 ms if nothing arrives', async () => {
  vi.useFakeTimers();
  const { waitForVoices } = await import('./speak');
  const p = waitForVoices();
  vi.advanceTimersByTime(2000);
  expect(await p).toEqual([]);
});
test('playItem plays a bundled file when the manifest lists it', async () => {
  vi.doMock('./manifest.json', () => ({ default: { 'vi-phrase-001': 'vi/vi-phrase-001.mp3' } }));
  const { playItem } = await import('./speak');
  expect(await playItem(item('vi-phrase-001'))).toBe('file');
  expect(played[0]).toContain('audio/vi/vi-phrase-001.mp3');
  expect(spoken.length).toBe(0);
  vi.doUnmock('./manifest.json');
});
test('playItem speaks with the picked voice otherwise', async () => {
  voices = [voice('Tingting', 'zh-CN')];
  const { playItem } = await import('./speak');
  expect(await playItem(item('zh-test-no-file', 'zh'))).toBe('tts');
  expect(spoken[0].text).toBe('你好');
  expect(spoken[0].voice?.name).toBe('Tingting');
  expect(spoken[0].lang).toBe('zh-CN');
  expect(spoken[0].rate).toBeCloseTo(0.9);
});
test('playItem returns no-voice and does not speak when no voice matches', async () => {
  vi.useFakeTimers();
  voices = [voice('Samantha', 'en-US')];
  const { playItem } = await import('./speak');
  const p = playItem(item('vi-test-no-file'));
  await vi.advanceTimersByTimeAsync(2000);
  expect(await p).toBe('no-voice');
  expect(spoken.length).toBe(0);
});

test('speakText speaks arbitrary text with the language voice', async () => {
  voices = [voice('Linh', 'vi-VN')];
  const { speakText } = await import('./speak');
  expect(await speakText('mà', 'vi')).toBe('tts');
  expect(spoken[0].text).toBe('mà');
  expect(spoken[0].lang).toBe('vi-VN');
});

test('slow playback: files at 0.7x keeping pitch, phone voice at 0.6', async () => {
  vi.doMock('./manifest.json', () => ({ default: { 'vi-phrase-001': 'vi/vi-phrase-001.mp3' } }));
  const { playItem } = await import('./speak');
  await playItem(item('vi-phrase-001'), true);
  expect(played[0]).toMatch(/vi-phrase-001\.mp3@0\.7$/);
  await playItem(item('vi-phrase-001'));
  expect(played[1]).toMatch(/@1$/);
  vi.doUnmock('./manifest.json');
  vi.resetModules();
  voices = [voice('Linh', 'vi-VN')];
  const fresh = await import('./speak');
  await fresh.playItem(item('vi-test-no-file'), true);
  expect(spoken[0].rate).toBeCloseTo(0.6);
});
