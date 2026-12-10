import { useEffect, useLayoutEffect, useMemo, useState } from 'preact/hooks';
import { useAppState } from '../app/state';
import { getItems } from '../content/index';
import type { Lang } from '../content/types';
import { chat, freeRequestsLeft, AiRequestError, type AiError, type ChatMessage } from '../ai/openrouter';
import { SCENARIOS, DEFAULT_MODEL, type Scenario } from '../ai/scenarios';
import { buildClipboardPrompt, buildSystemPrompt } from '../ai/prompt';
import { speakText } from '../audio/speak';

const KICKOFF = '(Start the role-play now with your first line.)';
const TIP_DONE = 'talk:keyboard-tip-done';

const ERRORS: Record<AiError, string> = {
  'rate-limited': "Today's free AI messages are used up (resets 7am Vietnam / 8am China).",
  'bad-key': 'Your OpenRouter key was rejected — check it in Settings.',
  'model-unavailable': "This free model isn't available — pick another in Settings.",
  offline: 'No internet — AI chat needs a connection.',
  unknown: 'Something went wrong with the AI. Try again, or continue in the Claude app.',
};

interface Saved { scenarioId: string; messages: ChatMessage[] }
const storeKey = (lang: Lang) => `talk:${lang}`;
const loadSaved = (lang: Lang): Saved | null => {
  try { return JSON.parse(sessionStorage.getItem(storeKey(lang)) ?? 'null'); } catch { return null; }
};

const HAN = /\p{Script=Han}/u;
function speakable(content: string, lang: Lang): string {
  return content
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('Tip:') && (lang === 'vi' || HAN.test(l)))
    .join(' ');
}

export function Talk() {
  const { settings, progress, go } = useAppState();
  const lang = settings.lang;
  const key = settings.openrouterKey;
  const model = settings.aiModel?.[lang] ?? DEFAULT_MODEL[lang];
  const saved = useMemo(() => loadSaved(lang), [lang]);
  const [scenario, setScenario] = useState<Scenario | null>(
    () => SCENARIOS.find((s) => s.id === saved?.scenarioId) ?? null);
  const [messages, setMessages] = useState<ChatMessage[]>(saved?.messages ?? []);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [left, setLeft] = useState<number | undefined>();
  const [tipDone, setTipDone] = useState(() => localStorage.getItem(TIP_DONE) === '1');

  const items = getItems(lang);
  const studyWords = useMemo(
    () => items.filter((i) => (progress[i.id]?.reps ?? 0) >= 1).sort((a, b) => a.priority - b.priority).slice(0, 20),
    [items, progress]);
  const weakWords = useMemo(
    () => items.filter((i) => (progress[i.id]?.lapses ?? 0) >= 2).slice(0, 10),
    [items, progress]);

  useEffect(() => { if (key) freeRequestsLeft(key).then(setLeft); }, [key]);

  // Layout effect: saved synchronously, so switching apps right after a reply keeps it.
  useLayoutEffect(() => {
    if (scenario) sessionStorage.setItem(storeKey(lang), JSON.stringify({ scenarioId: scenario.id, messages }));
    else sessionStorage.removeItem(storeKey(lang));
  }, [lang, scenario, messages]);

  const ask = async (convo: ChatMessage[]) => {
    if (!key) return;
    setBusy(true);
    setError('');
    try {
      const reply = await chat(key, model, convo);
      setMessages([...convo, { role: 'assistant', content: reply }]);
      const say = speakable(reply, lang);
      if (say) void speakText(say, lang);
      freeRequestsLeft(key).then(setLeft);
    } catch (e) {
      setError(ERRORS[e instanceof AiRequestError ? e.kind : 'unknown']);
    } finally {
      setBusy(false);
    }
  };

  const start = (s: Scenario) => {
    setScenario(s);
    setCopied(false);
    const convo: ChatMessage[] = [
      { role: 'system', content: buildSystemPrompt(s, studyWords, weakWords) },
      { role: 'user', content: KICKOFF },
    ];
    setMessages(convo);
    void ask(convo);
  };

  const send = () => {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft('');
    const convo: ChatMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(convo);
    void ask(convo);
  };

  const copyToClaude = async () => {
    if (!scenario) return;
    const history = messages.filter((m) => m.content !== KICKOFF);
    await navigator.clipboard.writeText(buildClipboardPrompt(scenario, studyWords, weakWords, history));
    setCopied(true);
  };

  const header = (
    <>
      <p class="muted"><small>Free AI models may log chats — don't share personal details.</small></p>
      {!key && (
        <div class="notice">
          <p>Add your free OpenRouter key in Settings</p>
          <button onClick={() => go('settings')}>Open Settings</button>
        </div>
      )}
      {key && left !== undefined && <p class="muted">Free AI messages left today: {left}</p>}
      {!tipDone && (
        <div class="notice">
          <p>
            Tip: talk to the AI with your keyboard's 🎙️ mic. Add Vietnamese and Chinese keyboards in
            Settings › General › Keyboard › Keyboards, then switch keyboard with 🌐 before you speak.
          </p>
          <button onClick={() => { localStorage.setItem(TIP_DONE, '1'); setTipDone(true); }}>Got it</button>
        </div>
      )}
    </>
  );

  if (!scenario) {
    return (
      <section>
        <h2>Talk with AI</h2>
        {header}
        <p>Pick a scene. The AI plays the local; you reply in {lang === 'vi' ? 'Vietnamese' : 'Chinese'}.</p>
        {SCENARIOS.filter((s) => s.lang === lang).map((s) => (
          <button key={s.id} class="secondary" style="text-align:left" onClick={() => start(s)}>{s.title}</button>
        ))}
      </section>
    );
  }

  const visible = messages.filter((m) => m.role !== 'system' && m.content !== KICKOFF);
  return (
    <section>
      <div class="row" style="align-items:center">
        <h2 style="flex:2;margin:0">{scenario.title}</h2>
        <button onClick={() => { setScenario(null); setMessages([]); setError(''); }}>Change scene</button>
      </div>
      {header}
      <div class="chat">
        {visible.map((m, i) => m.role === 'user'
          ? <p key={i} class="bubble me">{m.content}</p>
          : (
            <div key={i} class="bubble ai">
              {m.content.split('\n').filter((l) => l.trim()).map((l, j) => (
                l.trim().startsWith('Tip:')
                  ? <p key={j} class="tip">{l.trim()}</p>
                  : <p key={j} style="margin:2px 0">{l.trim()}</p>
              ))}
              <button class="icon" aria-label="Replay" onClick={() => void speakText(speakable(m.content, lang), lang)}>🔊</button>
            </div>
          ))}
        {busy && <p class="muted">…</p>}
      </div>
      {error && <p class="notice bad">{error}</p>}
      {key && (
        <form class="row" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <input
            type="text" aria-label="Your reply" placeholder={lang === 'vi' ? 'Nói gì đó…' : '说点什么…'}
            lang={lang === 'vi' ? 'vi' : 'zh-CN'} value={draft} style="flex:3"
            onInput={(e) => setDraft((e.target as HTMLInputElement).value)}
          />
          <button type="submit" class="primary" disabled={busy}>Send</button>
        </form>
      )}
      <button class="secondary" onClick={copyToClaude}>Continue in Claude app</button>
      {copied && <p class="ok">Copied — paste it into the Claude app and tap the voice button</p>}
    </section>
  );
}
