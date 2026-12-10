import { useEffect, useMemo, useState } from 'preact/hooks';
import { useAppState } from '../app/state';
import { getItems } from '../content/index';
import { SITUATIONS, type Item, type Situation } from '../content/types';
import { searchItems } from '../phrasebook/search';
import { playItem } from '../audio/speak';
import { loadFavourites, toggleFavourite } from '../storage/db';
import { NoVoiceHint } from './NoVoiceHint';

type Filter = Situation | 'favourites' | null;

export function Phrasebook() {
  const { settings } = useAppState();
  const lang = settings.lang;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>(null);
  const [favs, setFavs] = useState<string[]>([]);
  const [shown, setShown] = useState<Item | null>(null);
  const [noVoice, setNoVoice] = useState(false);

  useEffect(() => { loadFavourites(lang).then(setFavs); }, [lang]);

  const all = getItems(lang);
  const results = useMemo(() => {
    if (query.trim()) return searchItems(all, query);
    if (filter === 'favourites') return all.filter((i) => favs.includes(i.id));
    if (filter) return all.filter((i) => i.situation === filter).sort((a, b) => a.priority - b.priority);
    return [];
  }, [all, query, filter, favs]);

  const play = async (item: Item) => setNoVoice((await playItem(item)) === 'no-voice');

  if (shown) {
    return (
      <section>
        <button onClick={() => { setShown(null); setNoVoice(false); }}>← Back</button>
        <p class="show" data-testid="show-text">{shown.text}</p>
        {shown.romanization && <p class="roman" style="text-align:center">{shown.romanization}</p>}
        <p style="text-align:center">{shown.meaning}</p>
        <button class="primary big" aria-label="Play" onClick={() => play(shown)}>▶ Play</button>
        {noVoice && <NoVoiceHint lang={lang} />}
      </section>
    );
  }

  return (
    <section>
      <h2>Phrasebook</h2>
      <input
        type="search" placeholder="Search English, pinyin or the phrase…" value={query}
        onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
      />
      <div class="chips">
        <button class={filter === 'favourites' ? 'on' : ''} onClick={() => { setFilter('favourites'); setQuery(''); }}>Favourites</button>
        {SITUATIONS.map((s) => (
          <button key={s} class={filter === s ? 'on' : ''} aria-label={s} onClick={() => { setFilter(s); setQuery(''); }}>{s}</button>
        ))}
      </div>
      {!results.length && (
        <p class="muted">{query || filter ? 'Nothing found.' : 'Search, or pick a topic. Works without internet.'}</p>
      )}
      <ul class="list">
        {results.map((i) => (
          <li key={i.id}>
            <button class="link grow" style="text-align:left" onClick={() => setShown(i)}>
              <div>{i.text}</div>
              <small class="muted">{i.romanization ? `${i.romanization} · ` : ''}{i.meaning}</small>
            </button>
            <button
              class="icon" aria-label={`Favourite ${i.text}`} aria-pressed={favs.includes(i.id)}
              onClick={async () => setFavs(await toggleFavourite(lang, i.id))}
            >{favs.includes(i.id) ? '★' : '☆'}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
