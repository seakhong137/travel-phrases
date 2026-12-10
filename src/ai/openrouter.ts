const BASE = 'https://openrouter.ai/api/v1';

export interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string; }
export type AiError = 'bad-key' | 'rate-limited' | 'model-unavailable' | 'offline' | 'unknown';

export class AiRequestError extends Error {
  kind: AiError;
  constructor(kind: AiError, message?: string) {
    super(message ?? kind);
    this.kind = kind;
  }
}

function kindFor(status: number, message: string): AiError {
  if (status === 401 || status === 403) return 'bad-key';
  if (status === 429 || status === 402) return 'rate-limited';
  if (status === 404 || status === 503 || /no endpoints/i.test(message)) return 'model-unavailable';
  return 'unknown';
}

export async function chat(key: string, model: string, messages: ChatMessage[], signal?: AbortSignal): Promise<string> {
  if (!navigator.onLine) throw new AiRequestError('offline');
  let res: Response;
  try {
    res = await fetch(`${BASE}/chat/completions`, {
      method: 'POST',
      signal,
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'X-Title': 'Travel Phrases',
      },
      body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 300 }),
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new AiRequestError('offline');
  }
  const data = await res.json().catch(() => ({}));
  const message: string = data?.error?.message ?? '';
  if (!res.ok) throw new AiRequestError(kindFor(res.status, message), message);
  const content: string | undefined = data?.choices?.[0]?.message?.content;
  if (!content) throw new AiRequestError(message ? kindFor(res.status, message) : 'unknown', message);
  return content.trim();
}

export async function listFreeModels(): Promise<{ id: string; name: string }[]> {
  const res = await fetch(`${BASE}/models`);
  const data = await res.json();
  return (data?.data ?? [])
    .filter((m: { id: string }) => m.id.endsWith(':free'))
    .map((m: { id: string; name?: string }) => ({ id: m.id, name: m.name ?? m.id }));
}

export async function freeRequestsLeft(key: string): Promise<number | undefined> {
  try {
    const res = await fetch(`${BASE}/key`, { headers: { Authorization: `Bearer ${key}` } });
    const data = await res.json();
    const left = data?.data?.free_model_daily_requests?.remaining;
    return typeof left === 'number' ? left : undefined;
  } catch {
    return undefined;
  }
}
