import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/preact';
import { clear } from 'idb-keyval';
import type { ChatMessage } from '../ai/openrouter';

const mocks = vi.hoisted(() => ({
  replies: [] as (string | Error)[],
  calls: [] as { key: string; model: string; messages: ChatMessage[] }[],
  left: 47 as number | undefined,
  spoken: [] as string[],
}));
vi.mock('../ai/openrouter', async (orig) => {
  const real = await orig<typeof import('../ai/openrouter')>();
  return {
    ...real,
    chat: vi.fn(async (key: string, model: string, messages: ChatMessage[]) => {
      mocks.calls.push({ key, model, messages: [...messages] });
      const r = mocks.replies.shift() ?? 'OK';
      if (r instanceof Error) throw r;
      return r;
    }),
    listFreeModels: vi.fn(async () => [{ id: 'google/gemma-4-31b-it:free', name: 'Gemma 4 31B (free)' }, { id: 'meta/muse-ember-1.1:free', name: 'Muse (free)' }]),
    freeRequestsLeft: vi.fn(async () => mocks.left),
  };
});
vi.mock('../audio/speak', () => ({
  playItem: vi.fn(async () => 'tts'),
  speakText: vi.fn(async (t: string) => { mocks.spoken.push(t); return 'tts'; }),
}));

import { App } from '../app/App';
import { AiRequestError } from '../ai/openrouter';
import { loadSettings, saveSettings, saveCardState } from '../storage/db';
import { newCard } from '../learn/srs';
import { todayLocal } from '../learn/date';

const KEY = 'sk-or-test-1234';
const writes: string[] = [];

beforeEach(async () => {
  await clear();
  sessionStorage.clear();
  localStorage.clear();
  location.hash = '';
  mocks.replies = [];
  mocks.calls.length = 0;
  mocks.left = 47;
  mocks.spoken.length = 0;
  writes.length = 0;
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { writes.push(t); } }, configurable: true });
});

const withKey = () => saveSettings({ lang: 'vi', newPerDay: { vi: 12, zh: 6 }, openrouterKey: KEY });
const openTalk = () => { location.hash = '#/talk'; render(<App />); };
const startPho = async () => {
  fireEvent.click(await screen.findByRole('button', { name: /Order phở at a street stall/ }));
};

test('Settings saves the key and shows only the last 4 characters', async () => {
  location.hash = '#/settings';
  render(<App />);
  const input = await screen.findByLabelText('OpenRouter key');
  fireEvent.input(input, { target: { value: KEY } });
  fireEvent.click(screen.getByRole('button', { name: 'Save key' }));
  await waitFor(async () => expect((await loadSettings()).openrouterKey).toBe(KEY));
  expect(await screen.findByText('Key saved (ends in 1234)')).toBeTruthy();
  expect(document.body.textContent).not.toContain(KEY);
});

test('Settings model picker lists free models and saves per language', async () => {
  await withKey();
  location.hash = '#/settings';
  render(<App />);
  const select = (await screen.findByLabelText('AI model for Vietnamese')) as HTMLSelectElement;
  await waitFor(() => expect(select.options.length).toBe(2));
  fireEvent.change(select, { target: { value: 'meta/muse-ember-1.1:free' } });
  await waitFor(async () => expect((await loadSettings()).aiModel?.vi).toBe('meta/muse-ember-1.1:free'));
});

test('Talk without a key asks for one and offers the Claude app', async () => {
  openTalk();
  expect(await screen.findByText('Add your free OpenRouter key in Settings')).toBeTruthy();
  await startPho();
  fireEvent.click(await screen.findByRole('button', { name: 'Continue in Claude app' }));
  await waitFor(() => expect(writes[0]).toContain('Northern (Hanoi) Vietnamese'));
});

test('choosing a scenario gets the AI opening line and speaks it', async () => {
  await withKey();
  mocks.replies = ['Chào em! Em ăn gì?'];
  openTalk();
  await startPho();
  expect(await screen.findByText('Chào em! Em ăn gì?')).toBeTruthy();
  expect(mocks.spoken).toContain('Chào em! Em ăn gì?');
  expect(mocks.calls[0].key).toBe(KEY);
  expect(mocks.calls[0].model).toBe('google/gemma-4-31b-it:free');
  expect(mocks.calls[0].messages[0].role).toBe('system');
});

test('sending a message appends the reply and styles Tip lines', async () => {
  await withKey();
  mocks.replies = ['Chào em! Em ăn gì?', 'Vâng, một bát phở bò.\nTip: say "Cho tôi một bát phở bò"'];
  openTalk();
  await startPho();
  await screen.findByText('Chào em! Em ăn gì?');
  fireEvent.input(screen.getByLabelText('Your reply'), { target: { value: 'phở bò' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(await screen.findByText('phở bò')).toBeTruthy();
  const tip = await screen.findByText('Tip: say "Cho tôi một bát phở bò"');
  expect(tip.className).toContain('tip');
  expect(mocks.spoken).toContain('Vâng, một bát phở bò.');
  expect(mocks.spoken.some((t) => t.includes('Tip:'))).toBe(false);
});

test('study words are seen items; weak words are lapses ≥ 2', async () => {
  await withKey();
  const T = todayLocal();
  await saveCardState('vi', 'vi-phrase-001', { ...newCard(T), reps: 1 });
  await saveCardState('vi', 'vi-phrase-002', { ...newCard(T), reps: 0, lapses: 2 });
  openTalk();
  await startPho();
  await waitFor(() => expect(mocks.calls.length).toBe(1));
  const sys = mocks.calls[0].messages[0].content;
  expect(sys).toMatch(/studying: Xin chào\./);
  expect(sys).toMatch(/gently: Cảm ơn\./);
});

test('shows free requests left today', async () => {
  await withKey();
  openTalk();
  expect(await screen.findByText('Free AI messages left today: 47')).toBeTruthy();
});

test.each([
  ['rate-limited', "Today's free AI messages are used up (resets 7am Vietnam / 8am China)."],
  ['bad-key', 'Your OpenRouter key was rejected — check it in Settings.'],
  ['model-unavailable', "This free model isn't available — pick another in Settings."],
  ['offline', 'No internet — AI chat needs a connection.'],
] as const)('error %s keeps the conversation and offers the Claude app', async (kind, text) => {
  await withKey();
  mocks.replies = ['Chào em!', new AiRequestError(kind)];
  openTalk();
  await startPho();
  await screen.findByText('Chào em!');
  fireEvent.input(screen.getByLabelText('Your reply'), { target: { value: 'xin chào' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(await screen.findByText(text)).toBeTruthy();
  expect(screen.getByText('Chào em!')).toBeTruthy();
  expect(screen.getByText('xin chào')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Continue in Claude app' }));
  await waitFor(() => expect(writes[0]).toContain('Chào em!'));
  expect(writes[0]).not.toContain(KEY);
  expect(await screen.findByText('Copied — paste it into the Claude app and tap the voice button')).toBeTruthy();
});

test('one-time keyboard tip and privacy line', async () => {
  await withKey();
  openTalk();
  expect(await screen.findByText(/Settings › General › Keyboard › Keyboards/)).toBeTruthy();
  expect(screen.getByText("Free AI models may log chats — don't share personal details.")).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
  cleanup();
  openTalk();
  await screen.findByText(/Free AI models may log chats/);
  expect(screen.queryByText(/Settings › General › Keyboard › Keyboards/)).toBeNull();
});

test('conversation survives leaving and coming back', async () => {
  await withKey();
  mocks.replies = ['Chào em!'];
  openTalk();
  await startPho();
  await screen.findByText('Chào em!');
  cleanup();
  openTalk();
  expect(await screen.findByText('Chào em!')).toBeTruthy();
  expect(mocks.calls.length).toBe(1);
});
