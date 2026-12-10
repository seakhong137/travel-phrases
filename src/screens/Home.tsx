import { useMemo } from 'preact/hooks';
import { useAppState } from '../app/state';
import { getItems } from '../content/index';
import { countToday } from '../learn/session';
import { todayLocal } from '../learn/date';
import { InstallHint } from './InstallHint';

export function Home() {
  const { settings, progress, setLang, go } = useAppState();
  const lang = settings.lang;
  const counts = useMemo(
    () => countToday(getItems(lang), progress, todayLocal(), settings.newPerDay[lang]),
    [lang, progress, settings.newPerDay],
  );
  return (
    <section class="home">
      <InstallHint />
      <div class="lang-switch" role="group" aria-label="Language">
        <button class={lang === 'vi' ? 'on' : ''} aria-pressed={lang === 'vi'} onClick={() => setLang('vi')}>🇻🇳 Vietnamese</button>
        <button class={lang === 'zh' ? 'on' : ''} aria-pressed={lang === 'zh'} onClick={() => setLang('zh')}>🇨🇳 Chinese</button>
      </div>
      <p class="today">Today: {counts.due} reviews, {counts.new} new</p>
      <button class="primary big" onClick={() => go('practice')}>Start practice</button>
      <button class="secondary" onClick={() => go('talk')}>💬 Talk with AI</button>
    </section>
  );
}
