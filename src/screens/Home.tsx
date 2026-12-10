import { useMemo, useState } from 'preact/hooks';
import { useAppState } from '../app/state';
import { Icon } from '../app/Icon';
import { getItems } from '../content/index';
import { SITUATION_INFO, TILE_ORDER } from '../content/situations';
import { countToday } from '../learn/session';
import { todayLocal } from '../learn/date';
import { playItem } from '../audio/speak';
import { InstallHint } from './InstallHint';
import { NoVoiceHint } from './NoVoiceHint';

const COUNTRY = { vi: 'Vietnam', zh: 'China' } as const;

/** One of the 30 most useful phrases, changing each day. */
function phraseOfTheDay(lang: 'vi' | 'zh', today: string) {
  const top = getItems(lang).filter((i) => i.kind === 'phrase').sort((a, b) => a.priority - b.priority).slice(0, 30);
  const day = Math.floor(Date.parse(today) / 86_400_000);
  return top[day % top.length];
}

export function Home() {
  const { settings, progress, setLang, go } = useAppState();
  const lang = settings.lang;
  const today = todayLocal();
  const counts = useMemo(
    () => countToday(getItems(lang), progress, today, settings.newPerDay[lang]),
    [lang, progress, settings.newPerDay, today],
  );
  const daily = useMemo(() => phraseOfTheDay(lang, today), [lang, today]);
  const [noVoice, setNoVoice] = useState(false);

  return (
    <section class="home">
      <InstallHint />
      <div class="segmented" role="group" aria-label="Language">
        <button class={lang === 'vi' ? 'on' : ''} aria-pressed={lang === 'vi'} onClick={() => setLang('vi')}>🇻🇳 Vietnamese</button>
        <button class={lang === 'zh' ? 'on' : ''} aria-pressed={lang === 'zh'} onClick={() => setLang('zh')}>🇨🇳 Chinese</button>
      </div>

      <p class="eyebrow">Your phrasebook</p>
      <h2 class="hero">Your trip to {COUNTRY[lang]}</h2>

      <div class="practice-card">
        <div>
          <p class="practice-count">{counts.due + counts.new}<span> cards ready</span></p>
          <p class="practice-sub">Today: {counts.due} reviews, {counts.new} new</p>
        </div>
        <button class="primary" onClick={() => go('practice')}>Start practice</button>
      </div>

      <h3 class="section-title">Where are you today?</h3>
      <div class="tiles" role="group" aria-label="Situations">
        {TILE_ORDER.map((s) => (
          <button key={s} class={`tile tone-${SITUATION_INFO[s].tone}`} onClick={() => go('phrasebook', s)}>
            <span class="tile-emoji" aria-hidden="true">{SITUATION_INFO[s].emoji[lang]}</span>
            <span class="tile-label">{SITUATION_INFO[s].label}</span>
          </button>
        ))}
      </div>

      {daily && (
        <section class="daily" aria-label="Phrase of the day">
          <div class="grow">
            <p class="eyebrow">Phrase of the day</p>
            <p class="daily-text">{daily.text}</p>
            {daily.romanization && <p class="roman">{daily.romanization}</p>}
            <p class="daily-meaning">{daily.meaning}</p>
          </div>
          <button class="round" aria-label="Play phrase of the day"
            onClick={async () => setNoVoice((await playItem(daily)) === 'no-voice')}>
            <Icon name="play" size={20} />
          </button>
        </section>
      )}
      {noVoice && <NoVoiceHint lang={lang} />}

      <button class="ai-card" onClick={() => go('talk')}>
        <span class="ai-icon"><Icon name="chat" /></span>
        <span class="grow">
          <strong>Talk with AI</strong>
          <small>Role-play a café, taxi or market chat</small>
        </span>
        <Icon name="arrow" size={18} />
      </button>
    </section>
  );
}
