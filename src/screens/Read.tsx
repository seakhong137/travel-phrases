import { useState } from 'preact/hooks';
import { useAppState } from '../app/state';
import { getItems } from '../content/index';
import { VI_LETTERS, VI_TONES } from '../content/vi-guide';
import { playItem, speakText } from '../audio/speak';
import type { Item } from '../content/types';

function SignCard({ item }: { item: Item }) {
  const [open, setOpen] = useState(false);
  return (
    <div class="card">
      <button class="link" aria-label={item.text} onClick={() => { setOpen(true); void playItem(item); }}>
        <span class="target">{item.text}</span>
      </button>
      {open && (
        <>
          {item.romanization && <p class="roman">{item.romanization}</p>}
          <p>{item.meaning}</p>
        </>
      )}
    </div>
  );
}

export function Read() {
  const { settings } = useAppState();
  const lang = settings.lang;
  const signs = getItems(lang).filter((i) => i.kind === 'sign');
  return (
    <section>
      <h2>Read</h2>
      {lang === 'vi' && (
        <>
          <h3>The six tones (Hanoi)</h3>
          <ul class="list">
            {VI_TONES.map((t) => (
              <li key={t.name}>
                <span class="target" style="min-width:3ch">{t.example}</span>
                <div class="grow"><strong>{t.name}</strong> <small class="muted">— {t.description}</small></div>
                <button aria-label={`Play tone ${t.name}`} onClick={() => void speakText(t.example, 'vi', 0.7)}>▶</button>
              </li>
            ))}
          </ul>
          <h3>Letters that sound different</h3>
          <ul class="list">
            {VI_LETTERS.map((l) => (
              <li key={l.letter}>
                <strong style="min-width:5ch">{l.letter}</strong>
                <div class="grow">{l.sound} <small class="muted">· {l.example}</small></div>
              </li>
            ))}
          </ul>
          <h3>Signs and menus</h3>
          <p class="muted">Tap a word to hear it.</p>
        </>
      )}
      {lang === 'zh' && (
        <>
          <h3>Characters you'll see</h3>
          <p class="muted">Guess first, then tap to see the pinyin and meaning.</p>
        </>
      )}
      {lang === 'vi'
        ? (
          <ul class="list">
            {signs.map((s) => (
              <li key={s.id}>
                <button class="link grow" style="text-align:left" onClick={() => void playItem(s)}>{s.text}</button>
                <small class="muted">{s.meaning}</small>
              </li>
            ))}
          </ul>
        )
        : signs.map((s) => <SignCard key={s.id} item={s} />)}
    </section>
  );
}
