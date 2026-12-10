import { recognitionAvailable, listen, resetRecognitionForTests } from './recognize';
import { pickMimeType, createRecorder } from './recorder';

class FakeRec {
  static last: FakeRec;
  lang = ''; maxAlternatives = 1; interimResults = true; continuous = true;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  started = false;
  constructor() { FakeRec.last = this; }
  start() { this.started = true; }
  stop() {}
  abort() {}
}
const w = window as unknown as Record<string, unknown>;
const setOnline = (v: boolean) => Object.defineProperty(navigator, 'onLine', { value: v, configurable: true });

beforeEach(() => {
  resetRecognitionForTests();
  w.webkitSpeechRecognition = FakeRec;
  setOnline(true);
});
afterEach(() => { delete w.webkitSpeechRecognition; vi.useRealTimers(); });

test('unavailable when the API is missing', () => {
  delete w.webkitSpeechRecognition;
  expect(recognitionAvailable()).toBe(false);
});
test('unavailable when offline', () => {
  setOnline(false);
  expect(recognitionAvailable()).toBe(false);
});
test('available when present and online', () => {
  expect(recognitionAvailable()).toBe(true);
});
test('listen resolves alternatives and uses the right language tag', async () => {
  const p = listen('vi');
  const rec = FakeRec.last;
  expect(rec.lang).toBe('vi-VN');
  expect(rec.maxAlternatives).toBe(5);
  rec.onresult!({ results: [[{ transcript: 'cảm ơn' }, { transcript: 'cám ơn' }]] });
  await expect(p).resolves.toEqual(['cảm ơn', 'cám ơn']);
  listen('zh').catch(() => {});
  expect(FakeRec.last.lang).toBe('zh-CN');
});
test('not-allowed rejects and disables recognition for the session', async () => {
  const p = listen('zh');
  FakeRec.last.onerror!({ error: 'not-allowed' });
  await expect(p).rejects.toThrow('not-allowed');
  expect(recognitionAvailable()).toBe(false);
});
test('silence past 8 s rejects and disables', async () => {
  vi.useFakeTimers();
  const p = listen('vi');
  const check = expect(p).rejects.toThrow('timeout');
  vi.advanceTimersByTime(8000);
  await check;
  expect(recognitionAvailable()).toBe(false);
});
test('no-speech rejects but does not disable', async () => {
  const p = listen('vi');
  FakeRec.last.onerror!({ error: 'no-speech' });
  await expect(p).rejects.toThrow('no-speech');
  expect(recognitionAvailable()).toBe(true);
});
test('pickMimeType prefers audio/mp4', () => {
  expect(pickMimeType(() => true)).toBe('audio/mp4');
  expect(pickMimeType((t) => t.startsWith('audio/webm'))).toBe('audio/webm;codecs=opus');
  expect(pickMimeType(() => false)).toBeUndefined();
});
test('createRecorder throws mic-denied when permission is refused', async () => {
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: () => Promise.reject(Object.assign(new Error('x'), { name: 'NotAllowedError' })) },
  });
  await expect(createRecorder().start()).rejects.toThrow('mic-denied');
});
