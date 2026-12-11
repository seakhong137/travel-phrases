import { watchForUpdates } from './updates';

function setVisibility(v: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
  document.dispatchEvent(new Event('visibilitychange'));
}

test('checks for an update when the app comes back to the front', () => {
  const reg = { update: vi.fn(async () => {}) };
  const stop = watchForUpdates(reg);
  setVisibility('hidden');
  expect(reg.update).not.toHaveBeenCalled();
  setVisibility('visible');
  expect(reg.update).toHaveBeenCalledTimes(1);
  stop();
  setVisibility('visible');
  expect(reg.update).toHaveBeenCalledTimes(1);
});

test('also checks every half hour while open', () => {
  vi.useFakeTimers();
  const reg = { update: vi.fn(async () => {}) };
  const stop = watchForUpdates(reg);
  vi.advanceTimersByTime(30 * 60 * 1000);
  expect(reg.update).toHaveBeenCalledTimes(1);
  stop();
  vi.useRealTimers();
});

test('a failed check (offline) is ignored', async () => {
  const reg = { update: vi.fn(async () => { throw new Error('offline'); }) };
  const stop = watchForUpdates(reg);
  setVisibility('visible');
  await Promise.resolve();
  stop();
});
