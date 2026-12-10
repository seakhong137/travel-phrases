import { useState } from 'preact/hooks';
import { useAppState } from '../app/state';
import { getItem, getItems } from '../content/index';
import { buildSession, type SessionCard } from '../learn/session';
import { todayLocal } from '../learn/date';
import type { Rating } from '../learn/srs';
import { playItem } from '../audio/speak';
import { SpeakCard } from './SpeakCard';
import { NoVoiceHint } from './NoVoiceHint';

const RATINGS: { r: Rating; label: string }[] = [
  { r: 'again', label: 'Again' }, { r: 'hard', label: 'Hard' }, { r: 'good', label: 'Good' }, { r: 'easy', label: 'Easy' },
];

export function Practice() {
  const { settings, progress, recordReview, go } = useAppState();
  const lang = settings.lang;
  const [queue, setQueue] = useState<SessionCard[]>(() =>
    buildSession(getItems(lang), progress, todayLocal(), settings.newPerDay[lang]));
  const [pos, setPos] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [spoke, setSpoke] = useState<boolean | null>(null);
  const [noVoice, setNoVoice] = useState(false);

  const card = queue[pos];
  if (!card) {
    return (
      <section class="card">
        <h2>Done for today</h2>
        <p class="muted">Come back tomorrow, or practise speaking and look things up meanwhile.</p>
        <button class="primary big" onClick={() => go('home')}>Back home</button>
      </section>
    );
  }
  const item = getItem(lang, card.itemId)!;

  const next = (rating: Rating) => {
    void recordReview(item.id, rating);
    if (rating === 'again') setQueue((q) => [...q, { ...card, isNew: false }]);
    setPos((p) => p + 1);
    setRevealed(false);
    setSpoke(null);
    setNoVoice(false);
  };

  return (
    <section class="practice">
      <div class="progress-head">
        <div class="bar" aria-hidden="true"><span style={{ width: `${(pos / queue.length) * 100}%` }} /></div>
        <p class="muted">{pos + 1} / {queue.length}{card.isNew ? ' · new' : ''}</p>
      </div>
      {card.mode === 'speak' ? (
        <>
          <SpeakCard key={`${pos}-${item.id}`} item={item} onResult={setSpoke} />
          {spoke !== null && (
            <button class="primary big" onClick={() => next(spoke ? 'good' : 'again')}>Next</button>
          )}
        </>
      ) : (
        <div class="card flash" key={`${pos}-${item.id}`}>
          {card.isNew && <p class="eyebrow">New phrase</p>}
          <p class="target">{item.text}</p>
          {item.romanization && <p class="roman">{item.romanization}</p>}
          <div class="row listen">
            <button onClick={async () => setNoVoice((await playItem(item)) === 'no-voice')}>▶ Play</button>
            <button aria-label="Play slowly" onClick={async () => setNoVoice((await playItem(item, true)) === 'no-voice')}>🐢 Slow</button>
          </div>
          {noVoice && <NoVoiceHint lang={lang} />}
          {revealed ? (
            <>
              <p class="meaning">{item.meaning}</p>
              {item.note && <p class="muted">{item.note}</p>}
              <div class="row ratings">
                {RATINGS.map(({ r, label }) => <button key={r} onClick={() => next(r)}>{label}</button>)}
              </div>
            </>
          ) : (
            <button class="primary big" onClick={() => setRevealed(true)}>Show meaning</button>
          )}
        </div>
      )}
    </section>
  );
}
