import { chat, listFreeModels, freeRequestsLeft, AiRequestError } from './openrouter';
import { SCENARIOS, DEFAULT_MODEL } from './scenarios';
import { buildSystemPrompt, buildClipboardPrompt } from './prompt';
import { getItem } from '../content/index';

const calls: { url: string; init?: RequestInit }[] = [];
const respond = (status: number, body: unknown) =>
  (globalThis.fetch = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch);

beforeEach(() => { calls.length = 0; Object.defineProperty(navigator, 'onLine', { value: true, configurable: true }); });

test('chat posts to OpenRouter and returns the reply', async () => {
  respond(200, { choices: [{ message: { content: 'Xin chào!' } }] });
  const out = await chat('sk-or-k', 'qwen/x:free', [{ role: 'user', content: 'hi' }]);
  expect(out).toBe('Xin chào!');
  expect(calls[0].url).toBe('https://openrouter.ai/api/v1/chat/completions');
  const headers = calls[0].init!.headers as Record<string, string>;
  expect(headers.Authorization).toBe('Bearer sk-or-k');
  expect(headers['X-Title']).toBe('Travel Phrases');
  const body = JSON.parse(calls[0].init!.body as string);
  expect(body).toMatchObject({ model: 'qwen/x:free', messages: [{ role: 'user', content: 'hi' }], max_tokens: 300 });
});

test.each([
  [401, 'bad-key'], [403, 'bad-key'], [429, 'rate-limited'], [402, 'rate-limited'], [404, 'model-unavailable'], [503, 'model-unavailable'], [500, 'unknown'],
])('chat maps HTTP %i to %s', async (status, kind) => {
  respond(status, { error: { message: 'x' } });
  await expect(chat('k', 'm', [])).rejects.toMatchObject({ kind });
});

test('chat maps a network failure to offline', async () => {
  globalThis.fetch = vi.fn(async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
  const err = await chat('k', 'm', []).catch((e) => e);
  expect(err).toBeInstanceOf(AiRequestError);
  expect(err.kind).toBe('offline');
});

test('listFreeModels keeps only :free models', async () => {
  respond(200, { data: [{ id: 'a/b:free', name: 'B (free)' }, { id: 'a/c', name: 'C' }] });
  expect(await listFreeModels()).toEqual([{ id: 'a/b:free', name: 'B (free)' }]);
});

test('freeRequestsLeft reads the remaining count or gives undefined', async () => {
  respond(200, { data: { free_model_daily_requests: { used: 3, limit: 50, remaining: 47 } } });
  expect(await freeRequestsLeft('k')).toBe(47);
  respond(200, { data: {} });
  expect(await freeRequestsLeft('k')).toBeUndefined();
  globalThis.fetch = vi.fn(async () => { throw new Error('x'); }) as unknown as typeof fetch;
  expect(await freeRequestsLeft('k')).toBeUndefined();
});

test('scenarios: at least 6 per language with the named ones', () => {
  for (const l of ['vi', 'zh'] as const) expect(SCENARIOS.filter((s) => s.lang === l).length).toBeGreaterThanOrEqual(6);
  const ids = SCENARIOS.map((s) => s.id);
  for (const id of ['pho-stall', 'dong-xuan-haggle', 'didi-to-hotel', 'dumpling-shop']) expect(ids).toContain(id);
  expect(DEFAULT_MODEL.vi).toMatch(/:free$/);
  expect(DEFAULT_MODEL.zh).toMatch(/:free$/);
});

test('system prompt carries the rules, the role and the words', () => {
  const study = [getItem('vi', 'vi-phrase-001')!];
  const weak = [getItem('vi', 'vi-phrase-002')!];
  const vi = buildSystemPrompt(SCENARIOS.find((s) => s.id === 'pho-stall')!, study, weak);
  expect(vi).toContain('Northern (Hanoi) Vietnamese');
  expect(vi).toContain('Xin chào');
  expect(vi).toContain('Cảm ơn');
  expect(vi).toMatch(/at most 2 short sentences/);
  expect(vi).toContain('Tip:');
  const zh = buildSystemPrompt(SCENARIOS.find((s) => s.id === 'dumpling-shop')!, [getItem('zh', 'zh-phrase-001')!], []);
  expect(zh).toContain('simplified Chinese characters');
  expect(zh).toMatch(/pinyin/);
  expect(zh).toContain('你好');
});

test('clipboard prompt includes instructions and history but never the key', () => {
  const s = SCENARIOS.find((x) => x.id === 'pho-stall')!;
  const text = buildClipboardPrompt(s, [], [], [
    { role: 'assistant', content: 'Chào em, ăn gì?' }, { role: 'user', content: 'Một bát phở bò' },
  ]);
  expect(text).toContain('Northern (Hanoi) Vietnamese');
  expect(text).toContain('Chào em, ăn gì?');
  expect(text).toContain('Một bát phở bò');
  expect(text).not.toMatch(/sk-or/);
});
