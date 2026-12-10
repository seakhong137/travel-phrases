import { useAppState } from '../app/state';

export function Settings() {
  const { settings, setNewPerDay } = useAppState();
  return (
    <section>
      <h2>Settings</h2>
      {(['vi', 'zh'] as const).map((l) => {
        const label = `New ${l === 'vi' ? 'Vietnamese' : 'Chinese'} phrases per day`;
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
    </section>
  );
}
