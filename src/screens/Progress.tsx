import { useState } from 'preact/hooks';
import { useAppState } from '../app/state';
import { getItems } from '../content/index';
import { SITUATIONS } from '../content/types';
import { todayLocal } from '../learn/date';
import { exportBackup, importBackup } from '../storage/backup';

export function Progress() {
  const { settings, progress, reloadProgress } = useAppState();
  const [message, setMessage] = useState('');
  const today = todayLocal();
  const items = getItems(settings.lang);
  const stats = (filter: (id: string) => boolean) => {
    const states = Object.entries(progress).filter(([id]) => filter(id)).map(([, s]) => s);
    return {
      learned: states.filter((s) => s.reps >= 1).length,
      due: states.filter((s) => s.due <= today).length,
      weak: states.filter((s) => s.lapses >= 2).length,
    };
  };
  const total = stats(() => true);

  const save = async () => {
    const blob = new Blob([await exportBackup()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `travel-phrases-backup-${today}.json`;
    a.click();
  };

  const restore = async (file: File | undefined) => {
    if (!file) return;
    const res = await importBackup(await file.text());
    if (res.ok) {
      await reloadProgress();
      setMessage('Progress restored');
    } else {
      setMessage(res.error);
    }
  };

  return (
    <section>
      <h2>Progress</h2>
      <div class="card">
        <p>Learned: {total.learned}</p>
        <p>Due today: {total.due}</p>
        <p>Weak: {total.weak}</p>
        <p class="muted">{items.filter((i) => i.kind === 'phrase').length} phrases in this language</p>
      </div>
      <table style="width:100%">
        <thead><tr><th style="text-align:left">Topic</th><th>Learned</th><th>Due</th><th>Weak</th></tr></thead>
        <tbody>
          {SITUATIONS.map((s) => {
            const ids = new Set(items.filter((i) => i.situation === s).map((i) => i.id));
            const st = stats((id) => ids.has(id));
            return <tr key={s}><td>{s}</td><td align="center">{st.learned}</td><td align="center">{st.due}</td><td align="center">{st.weak}</td></tr>;
          })}
        </tbody>
      </table>
      <h3>Backup</h3>
      <p class="muted">iPhones can clear website data. Save a backup to Files now and then.</p>
      <button class="primary" onClick={save}>Save a backup</button>
      <label class="field">
        <span>Restore from a backup file</span>
        <input type="file" accept="application/json,.json" aria-label="Restore from a backup file"
          onChange={(e) => void restore((e.target as HTMLInputElement).files?.[0])} />
      </label>
      {message && <p class="notice">{message}</p>}
    </section>
  );
}
