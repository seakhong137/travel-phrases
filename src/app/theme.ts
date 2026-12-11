export type Theme = 'system' | 'light' | 'dark';

const BAR = { light: '#fff8f0', dark: '#1a1210' } as const;

/**
 * Apply a theme to the page. 'system' follows the phone's Light/Dark setting.
 * Also remembered in localStorage so index.html can apply it before the first paint.
 */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'system') {
    delete root.dataset.theme;
    localStorage.removeItem('theme');
  } else {
    root.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }
  // Status-bar colour: pinned for an explicit choice, otherwise one per system mode.
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    const mode = m.media.includes('dark') ? 'dark' : 'light';
    m.content = theme === 'system' ? BAR[mode] : BAR[theme];
  });
}
