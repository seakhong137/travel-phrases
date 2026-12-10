import { useMemo, useState } from 'preact/hooks';
import { useAppState } from '../app/state';
import { getItems } from '../content/index';
import { SITUATIONS, type Situation } from '../content/types';
import { SITUATION_INFO } from '../content/situations';
import { SpeakCard } from './SpeakCard';

export function Speak() {
  const { settings, progress, recordReview } = useAppState();
  const lang = settings.lang;
  const [situation, setSituation] = useState<Situation | 'all'>('all');
  const [pos, setPos] = useState(0);
  const phrases = useMemo(
    () => getItems(lang)
      .filter((i) => i.kind === 'phrase' && (situation === 'all' || i.situation === situation))
      .sort((a, b) => a.priority - b.priority),
    [lang, situation],
  );
  const item = phrases[Math.min(pos, phrases.length - 1)];

  const choose = (s: Situation | 'all') => { setSituation(s); setPos(0); };
  const onResult = (pass: boolean) => {
    // A failed phrase you've already studied comes back for review sooner.
    if (!pass && progress[item.id]) void recordReview(item.id, 'again');
  };

  return (
    <section>
      <h2>Speak</h2>
      <div class="chips">
        {(['all', ...SITUATIONS] as const).map((s) => (
          <button key={s} class={situation === s ? 'on' : ''} onClick={() => choose(s)}>
            {s === 'all' ? 'All' : `${SITUATION_INFO[s].emoji[lang]} ${SITUATION_INFO[s].label}`}
          </button>
        ))}
      </div>
      {item && <SpeakCard key={item.id} item={item} onResult={onResult} />}
      <div class="row">
        <button disabled={pos === 0} onClick={() => setPos((p) => p - 1)}>← Previous</button>
        <button disabled={pos >= phrases.length - 1} onClick={() => setPos((p) => p + 1)}>Next phrase →</button>
      </div>
    </section>
  );
}
