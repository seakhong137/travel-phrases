import { useEffect, useRef, useState } from 'preact/hooks';
import type { Item } from '../content/types';
import { playItem } from '../audio/speak';
import { recognitionAvailable, listen } from '../speech/recognize';
import { createRecorder, type Recorder } from '../speech/recorder';
import { matchSpeech } from '../speech/match';
import { saveRecording } from '../storage/db';
import { NoVoiceHint } from './NoVoiceHint';

type Phase = 'idle' | 'recording' | 'done';

export function SpeakCard({ item, onResult }: { item: Item; onResult: (pass: boolean) => void }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ pass: boolean; heard: string } | null>(null);
  const [selfRate, setSelfRate] = useState(false);
  const [mine, setMine] = useState<string | null>(null);
  const [noVoice, setNoVoice] = useState(false);
  const recorder = useRef<Recorder | null>(null);
  const starting = useRef<Promise<boolean> | null>(null);
  const heard = useRef<Promise<string[]> | null>(null);

  useEffect(() => () => { if (mine) URL.revokeObjectURL(mine); }, [mine]);

  const playOriginal = async () => {
    const r = await playItem(item);
    setNoVoice(r === 'no-voice');
  };

  const begin = () => {
    if (phase === 'recording') return;
    setError('');
    setResult(null);
    setSelfRate(false);
    setPhase('recording');
    const rec = createRecorder();
    recorder.current = rec;
    heard.current = recognitionAvailable() ? listen(item.lang) : null;
    heard.current?.catch(() => {});
    starting.current = rec.start().then(
      () => true,
      (e: Error) => {
        setError(
          e.message === 'mic-denied'
            ? 'Microphone access is off — enable it in Settings › Safari › Microphone'
            : 'The microphone is not available on this device.',
        );
        setPhase('idle');
        return false;
      },
    );
  };

  const end = async () => {
    if (!starting.current) return;
    const ok = await starting.current;
    starting.current = null;
    if (!ok || !recorder.current) return;
    const blob = await recorder.current.stop();
    recorder.current = null;
    void saveRecording(item.lang, item.id, blob);
    if (typeof URL.createObjectURL === 'function') setMine(URL.createObjectURL(blob));
    setPhase('done');
    if (heard.current) {
      try {
        const alts = await heard.current;
        const r = matchSpeech(item.text, alts, item.lang);
        setResult(r);
        onResult(r.pass);
        return;
      } catch {
        // recognition failed: fall back to comparing by ear
      }
    }
    setSelfRate(true);
  };

  const playMine = () => {
    if (mine) void new Audio(mine).play();
  };

  const rateSelf = (pass: boolean) => {
    setSelfRate(false);
    onResult(pass);
  };

  return (
    <div class="card speak">
      <p class="target">{item.text}</p>
      {item.romanization && <p class="roman">{item.romanization}</p>}
      <p class="muted">{item.meaning}</p>
      <div class="row">
        <button aria-label="Play original" onClick={playOriginal}>▶ Play original</button>
        {phase === 'done' && <button aria-label="Play mine" onClick={playMine}>▶ Play mine</button>}
      </div>
      {noVoice && <NoVoiceHint lang={item.lang} />}
      <button
        class={`primary big mic ${phase === 'recording' ? 'live' : ''}`}
        aria-label="Hold to speak"
        onPointerDown={(e) => { e.preventDefault(); begin(); }}
        onPointerUp={() => void end()}
        onPointerCancel={() => void end()}
        onPointerLeave={() => void end()}
        onContextMenu={(e) => e.preventDefault()}
      >
        {phase === 'recording' ? '● Recording… release to stop' : '🎙️ Hold to speak'}
      </button>
      {error && <p class="bad">{error}</p>}
      {result?.pass && <p class="ok">Understood ✓</p>}
      {result && !result.pass && <p class="bad">Heard: {result.heard || '(nothing)'}</p>}
      {selfRate && (
        <div>
          <p class="muted">Compare the two recordings. How did it sound?</p>
          <div class="row">
            <button onClick={() => rateSelf(true)}>Sounded right</button>
            <button onClick={() => rateSelf(false)}>Not yet</button>
          </div>
        </div>
      )}
    </div>
  );
}
