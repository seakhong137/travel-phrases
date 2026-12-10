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

const NAV: { screen: Screen; label: string; icon: string }[] = [
  { screen: 'speak', label: 'Speak', icon: '🎙️' },
  { screen: 'phrasebook', label: 'Phrasebook', icon: '📖' },
  { screen: 'read', label: 'Read', icon: '👀' },
  { screen: 'progress', label: 'Progress', icon: '📈' },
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
  const { screen, go } = useAppState();
  return (
    <div class="app">
      <header class="top">
        <button class="link" onClick={() => go('home')}><h1>Travel Phrases</h1></button>
        <button class="icon" aria-label="Settings" onClick={() => go('settings')}>⚙️</button>
      </header>
      <main><Body /></main>
      <nav class="bottom">
        {NAV.map((n) => (
          <button key={n.screen} class={screen === n.screen ? 'on' : ''} aria-label={n.label} onClick={() => go(n.screen)}>
            <span aria-hidden="true">{n.icon}</span>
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
