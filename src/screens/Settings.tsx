import { useEffect, useState } from 'preact/hooks';
import { useAppState } from '../app/state';
import { listFreeModels } from '../ai/openrouter';
import { DEFAULT_MODEL } from '../ai/scenarios';
import type { Lang } from '../content/types';
import { startOfflineAudio, useOfflineAudio } from '../audio/offline';

/** e.g. "Version 11 Dec 2026, 20:41" — when this copy was built, in local time. */
function versionLabel(iso: string): string {
  const d = new Date(iso);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const p = (n: number) => String(n).padStart(2, '0');
  return `Version ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function OfflineAudio() {
  const s = useOfflineAudio();
  if (typeof caches === 'undefined' || !s.total) return null;
  const complete = s.saved === s.total;
  return (
    <div class="notice" role="status">
      {complete ? (
        <p>✓ All {s.total} recordings saved for offline</p>
      ) : s.running ? (
        <p>Saving audio for offline… {s.saved} of {s.total}</p>
      ) : (
        <>
          <p>{s.saved} of {s.total} recordings saved for offline</p>
          <p class="muted"><small>Keep the app open on Wi-Fi to finish.</small></p>
          <button onClick={() => void startOfflineAudio()}>Save the rest now</button>
        </>
      )}
    </div>
  );
}

const NAMES: Record<Lang, string> = { vi: 'Vietnamese', zh: 'Chinese' };

export function Settings() {
  const { settings, setNewPerDay, updateSettings } = useAppState();
  const [keyDraft, setKeyDraft] = useState('');
  const [models, setModels] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => { listFreeModels().then(setModels).catch(() => setModels([])); }, []);

  const saveKey = () => {
    const k = keyDraft.trim();
    if (!k) return;
    updateSettings({ openrouterKey: k });
    setKeyDraft('');
  };

  return (
    <section>
      <h2>Settings</h2>
      <div class="field">
        <span>Appearance</span>
        <div class="segmented" role="group" aria-label="Appearance">
          {([['system', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']] as const).map(([t, label]) => {
            const on = (settings.theme ?? 'system') === t;
            return (
              <button key={t} class={on ? 'on' : ''} aria-pressed={on} onClick={() => updateSettings({ theme: t })}>{label}</button>
            );
          })}
        </div>
      </div>
      <OfflineAudio />
      {(['vi', 'zh'] as const).map((l) => {
        const label = `New ${NAMES[l]} phrases per day`;
        return (
          <label class="field" key={l}>
            <span>{label}: <strong>{settings.newPerDay[l]}</strong></span>
            <input
              type="range" min="0" max="30" step="1" aria-label={label}
              value={settings.newPerDay[l]}
              onInput={(e) => setNewPerDay(l, Number((e.target as HTMLInputElement).value))}
            />
          </label>
        );
      })}

      <h3>AI conversation (free)</h3>
      <p class="muted">
        Uses your own free OpenRouter account. Get a key at openrouter.ai → Keys. The key stays on this phone only and is never
        put in backups.
      </p>
      {settings.openrouterKey && (
        <p class="ok">Key saved (ends in {settings.openrouterKey.slice(-4)})</p>
      )}
      <label class="field">
        <span>{settings.openrouterKey ? 'Replace key' : 'Paste your key'}</span>
        <input
          type="password" autocomplete="off" aria-label="OpenRouter key" placeholder="sk-or-…" value={keyDraft}
          onInput={(e) => setKeyDraft((e.target as HTMLInputElement).value)}
        />
      </label>
      <div class="row">
        <button class="primary" onClick={saveKey}>Save key</button>
        {settings.openrouterKey && (
          <button onClick={() => updateSettings({ openrouterKey: undefined })}>Remove key</button>
        )}
      </div>
      {(['vi', 'zh'] as const).map((l) => {
        const value = settings.aiModel?.[l] ?? DEFAULT_MODEL[l];
        const options = models.some((m) => m.id === value) || !models.length
          ? models
          : [{ id: value, name: `${value} (not in today's free list)` }, ...models];
        return (
          <label class="field" key={`m-${l}`}>
            <span>AI model for {NAMES[l]}</span>
            <select
              aria-label={`AI model for ${NAMES[l]}`} value={value}
              onChange={(e) => updateSettings({
                aiModel: { ...DEFAULT_MODEL, ...settings.aiModel, [l]: (e.target as HTMLSelectElement).value },
              })}
            >
              {options.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
        );
      })}
      <p class="muted version">{versionLabel(__BUILD_TIME__)}</p>
    </section>
  );
}
