import { createContext } from 'preact';
import { useCallback, useContext, useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { Lang } from '../content/types';
import { review, newCard, type CardState, type Rating } from '../learn/srs';
import { todayLocal } from '../learn/date';
import {
  DEFAULT_SETTINGS, loadProgress, loadSettings, saveCardState, saveSettings, type Settings, logActivity } from '../storage/db';

export type Screen = 'home' | 'practice' | 'speak' | 'phrasebook' | 'read' | 'progress' | 'settings' | 'talk';
const SCREENS: Screen[] = ['home', 'practice', 'speak', 'phrasebook', 'read', 'progress', 'settings', 'talk'];

export interface AppState {
  ready: boolean;
  screen: Screen;
  settings: Settings;
  progress: Record<string, CardState>;
  setLang(lang: Lang): void;
  setNewPerDay(lang: Lang, n: number): void;
  updateSettings(patch: Partial<Settings>): void;
  recordReview(itemId: string, rating: Rating): Promise<void>;
  reloadProgress(): Promise<void>;
  /** Re-read settings and progress from storage (after restoring a backup). */
  reloadAll(): Promise<void>;
  /** Open a screen; `topic` opens Phrasebook on one situation. */
  go(screen: Screen, topic?: string): void;
}

const Ctx = createContext<AppState | null>(null);

function screenFromHash(): Screen {
  const s = location.hash.replace(/^#\/?/, '').split('?')[0] as Screen;
  return SCREENS.includes(s) ? s : 'home';
}

export function AppStateProvider({ children }: { children: ComponentChildren }) {
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<Screen>(screenFromHash());
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [progress, setProgress] = useState<Record<string, CardState>>({});

  useEffect(() => {
    const onHash = () => setScreen(screenFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    loadSettings().then(async (s) => {
      setSettings(s);
      setProgress(await loadProgress(s.lang));
      setReady(true);
    });
  }, []);


  const setLang = useCallback((lang: Lang) => {
    setSettings((cur) => {
      const next = { ...cur, lang };
      void saveSettings(next);
      return next;
    });
    loadProgress(lang).then(setProgress);
  }, []);

  const setNewPerDay = useCallback((lang: Lang, n: number) => {
    setSettings((cur) => {
      const next = { ...cur, newPerDay: { ...cur.newPerDay, [lang]: n } };
      void saveSettings(next);
      return next;
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((cur) => {
      const next = { ...cur, ...patch };
      void saveSettings(next);
      return next;
    });
  }, []);

  const recordReview = useCallback(async (itemId: string, rating: Rating) => {
    const today = todayLocal();
    const lang = settings.lang;
    const prev = progress[itemId] ?? newCard(today);
    const next = review(prev, rating, today);
    setProgress((p) => ({ ...p, [itemId]: next }));
    await saveCardState(lang, itemId, next);
    await logActivity(today);
  }, [settings.lang, progress]);

  const reloadProgress = useCallback(async () => {
    setProgress(await loadProgress(settings.lang));
  }, [settings.lang]);

  const reloadAll = useCallback(async () => {
    const s = await loadSettings();
    setSettings(s);
    setProgress(await loadProgress(s.lang));
  }, []);

  const go = useCallback((s: Screen, topic?: string) => {
    location.hash = s === 'home' ? '' : `#/${s}${topic ? `?topic=${encodeURIComponent(topic)}` : ''}`;
    setScreen(s);
  }, []);

  return (
    <Ctx.Provider value={{ ready, screen, settings, progress, setLang, setNewPerDay, updateSettings, recordReview, reloadProgress, reloadAll, go }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAppState(): AppState {
  const s = useContext(Ctx);
  if (!s) throw new Error('useAppState outside AppStateProvider');
  return s;
}
