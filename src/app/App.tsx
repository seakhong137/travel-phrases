import './styles.css';
import { AppStateProvider, useAppState, type Screen } from './state';
import { Home } from '../screens/Home';
import { Settings } from '../screens/Settings';
import { Practice } from '../screens/Practice';
import { Speak } from '../screens/Speak';
import { Phrasebook } from '../screens/Phrasebook';
import { Read } from '../screens/Read';
import { Progress } from '../screens/Progress';
import { Talk } from '../screens/Talk';
import { Icon, type IconName } from './Icon';
import { useEffect } from 'preact/hooks';
import { startOfflineAudio } from '../audio/offline';
import { applyTheme } from './theme';

const NAV: { screen: Screen; label: string; icon: IconName }[] = [
  { screen: 'home', label: 'Home', icon: 'home' },
  { screen: 'speak', label: 'Speak', icon: 'mic' },
  { screen: 'phrasebook', label: 'Phrasebook', icon: 'book' },
  { screen: 'read', label: 'Read', icon: 'eye' },
  { screen: 'progress', label: 'Progress', icon: 'chart' },
];

function Body() {
  const { ready, screen } = useAppState();
  if (!ready) return <p class="muted">Loading…</p>;
  switch (screen) {
    case 'settings': return <Settings />;
    case 'practice': return <Practice />;
    case 'speak': return <Speak />;
    case 'phrasebook': return <Phrasebook />;
    case 'read': return <Read />;
    case 'progress': return <Progress />;
    case 'talk': return <Talk />;
    default: return <Home />;
  }
}

function Shell() {
  const { screen, go, settings } = useAppState();
  useEffect(() => applyTheme(settings.theme ?? 'system'), [settings.theme]);
  // Fetch any recordings not yet saved, in the background, separate from app updates.
  useEffect(() => {
    const run = () => { if (navigator.onLine !== false) void startOfflineAudio(); };
    run();
    window.addEventListener('online', run);
    return () => window.removeEventListener('online', run);
  }, []);
  return (
    <div class="app">
      <header class="top">
        <button class="link brand" onClick={() => go('home')}>
          <span class="logo" aria-hidden="true">✈</span><h1>Travel Phrases</h1>
        </button>
        <button class="icon" aria-label="Settings" onClick={() => go('settings')}><Icon name="sliders" /></button>
      </header>
      <main><Body /></main>
      <nav class="bottom">
        {NAV.map((n) => (
          <button key={n.screen} class={screen === n.screen ? 'on' : ''} aria-label={n.label} onClick={() => go(n.screen)}>
            <Icon name={n.icon} />
            <small aria-hidden="true">{n.label}</small>
          </button>
        ))}
      </nav>
    </div>
  );
}

export function App() {
  return (
    <AppStateProvider>
      <Shell />
    </AppStateProvider>
  );
}
