import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app/App';
import { watchForUpdates } from './app/updates';

render(<App />, document.getElementById('app')!);

// Reloads onto a new version as soon as it has downloaded (registerType: autoUpdate).
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (reg) watchForUpdates(reg);
  },
});
