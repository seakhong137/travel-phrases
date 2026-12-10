import { useState } from 'preact/hooks';

const DONE = 'install-hint-dismissed';

export function shouldShowInstallHint(ua: string, standalone: boolean): boolean {
  return /iPhone|iPad|iPod/.test(ua) && !standalone;
}

const isStandalone = () =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches);

export function InstallHint({ ua = navigator.userAgent, standalone = isStandalone() }: { ua?: string; standalone?: boolean }) {
  const [hidden, setHidden] = useState(() => localStorage.getItem(DONE) === '1');
  if (hidden || !shouldShowInstallHint(ua, standalone)) return null;
  return (
    <div class="notice">
      <p>📲 Tap Share → Add to Home Screen to use offline.</p>
      <p>
        <small>For clearer audio, install the Enhanced voices: Settings › Accessibility › Spoken Content › Voices ›
          Vietnamese and Chinese.</small>
      </p>
      <button aria-label="Dismiss" onClick={() => { localStorage.setItem(DONE, '1'); setHidden(true); }}>Got it</button>
    </div>
  );
}
