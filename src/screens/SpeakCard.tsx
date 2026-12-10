import { useEffect, useRef, useState } from 'preact/hooks';
import type { Item } from '../content/types';
import { playItem } from '../audio/speak';
import { recognitionAvailable, listen } from '../speech/recognize';
import { createRecorder, type Recorder } from '../speech/recorder';
import { matchSpeech, type MatchResult } from '../speech/match';
import { saveRecording } from '../storage/db';
import { NoVoiceHint } from './NoVoiceHint';

type Phase = 'idle' | 'starting' | 'recording' | 'done';
type Heard = Promise<string[]> & { stop?: () => void };

export function SpeakCard({ item, onResult }: { item: Item; onResult: (pass: boolean) => void }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');
  const [result, setResult] = useState<MatchResult | null>(null);
  const [selfRate, setSelfRate] = useState(false);
  const [mine, setMine] = useState<string | null>(null);
  const [noVoice, setNoVoice] = useState(false);
  const busy = useRef(false);
  const recorder = useRef<Recorder | null>(null);
  const starting = useRef<Promise<boolean> | null>(null);
  const heard = useRef<Heard | null>(null);

  useEffect(() => () => { if (mine) URL.revokeObjectURL(mine); }, [mine]);

  const playOriginal = async (slow = false) => {
    const r = await playItem(item, slow);
    setNoVoice(r === 'no-voice');
  };

  const begin = () => {
    if (busy.current) return;
    busy.current = true;
    setError('');
    setResult(null);
    setSelfRate(false);
    setPhase('starting');
    const rec = createRecorder();
    recorder.current = rec;
    starting.current = rec.start().then(
      () => {
        // Only start recognising once the mic is really open, so the first syllable isn't lost.
        heard.current = recognitionAvailable() ? listen(item.lang) : null;
        heard.current?.catch(() => {});
        setPhase('recording');
        return true;
      },
      (e: Error) => {
        setError(
          e.message === 'mic-denied'
            ? 'Microphone access is off — enable it in Settings › Safari › Microphone'
            : 'The microphone is not available on this device.',
        );
        setPhase('idle');
        // You can still say it out loud and judge it against the original.
        setSelfRate(true);
        busy.current = false;
        return false;
      },
    );
  };

  const end = async () => {
    if (!starting.current) return;
    const ok = await starting.current;
    starting.current = null;
    if (!ok || !recorder.current) return;
    heard.current?.stop?.();
    const blob = await recorder.current.stop();
    recorder.current = null;
    busy.current = false;
    void saveRecording(item.lang, item.id, blob);
    if (typeof URL.createObjectURL === 'function') setMine(URL.createObjectURL(blob));
    setPhase('done');
    if (heard.current) {
      try {
        const r = matchSpeech(item.text, await heard.current, item.lang);
        if (!r.unsure) {
          setResult(r);
          onResult(r.pass);
          return;
        }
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
      <div class="row listen">
        <button aria-label="Play original" onClick={() => playOriginal()}>▶ Play original</button>
        <button aria-label="Play slowly" onClick={() => playOriginal(true)}>🐢 Slow</button>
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
        {phase === 'recording' ? '● Recording… release to stop' : phase === 'starting' ? 'Opening mic…' : '🎙️ Hold to speak'}
      </button>
      {error && <p class="bad">{error}</p>}
      {result?.pass && <p class="ok">Understood ✓</p>}
      {result && !result.pass && <p class="bad">Heard: {result.heard || '(nothing)'}</p>}
      {selfRate && (
        <div>
          <p class="muted">{error ? 'Say it out loud, then judge it against the original.' : 'Compare the two recordings. How did it sound?'}</p>
          <div class="row">
            <button onClick={() => rateSelf(true)}>Sounded right</button>
            <button onClick={() => rateSelf(false)}>Not yet</button>
          </div>
        </div>
      )}
    </div>
  );
}
