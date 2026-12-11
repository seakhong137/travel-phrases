import { useEffect, useMemo, useState } from 'preact/hooks';
import { useAppState } from '../app/state';
import { getItems } from '../content/index';
import { SITUATION_INFO, TILE_ORDER } from '../content/situations';
import { todayLocal } from '../learn/date';
import { lastDays, streakDays } from '../learn/streak';
import { exportBackup, importBackup } from '../storage/backup';
import { loadActivity } from '../storage/db';
import { playItem } from '../audio/speak';
import { Icon } from '../app/Icon';

function Ring({ value }: { value: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg class="ring" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r={r} class="ring-track" />
      <circle cx="60" cy="60" r={r} class="ring-fill" stroke-dasharray={c} stroke-dashoffset={c * (1 - value)} />
      <text x="60" y="60" class="ring-text">{Math.round(value * 100)}%</text>
    </svg>
  );
}

export function Progress() {
  const { settings, progress, reloadAll } = useAppState();
  const [message, setMessage] = useState('');
  const [activity, setActivity] = useState<Record<string, number>>({});
  const today = todayLocal();
  const lang = settings.lang;
  const items = getItems(lang);

  useEffect(() => { loadActivity().then(setActivity); }, [progress]);

  const known = (id: string) => (progress[id]?.reps ?? 0) >= 1;
  const learned = items.filter((i) => known(i.id)).length;
  const due = Object.values(progress).filter((s) => s.due <= today).length;
  const weak = useMemo(
    () => items.filter((i) => (progress[i.id]?.lapses ?? 0) >= 2)
      .sort((a, b) => progress[b.id].lapses - progress[a.id].lapses),
    [items, progress],
  );
  const streak = streakDays(activity, today);
  const week = lastDays(activity, today, 7);
  const peak = Math.max(1, ...week.map((d) => d.count));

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
      await reloadAll();
      setMessage('Progress restored');
    } else {
      setMessage(res.error);
    }
  };

  return (
    <section class="progress">
      <h2>Progress</h2>

      <div class="overview">
        <Ring value={items.length ? learned / items.length : 0} />
        <div>
          <p class="eyebrow">{lang === 'vi' ? 'Vietnamese' : 'Chinese'}</p>
          <p class="overview-big">{learned} of {items.length} phrases and signs learned</p>
        </div>
      </div>

      <div class="stats">
        <div class="stat tone-teal" aria-label={`Learned: ${learned}`}><b>{learned}</b><span>Learned</span></div>
        <div class="stat tone-coral" aria-label={`Due today: ${due}`}><b>{due}</b><span>Due today</span></div>
        <div class="stat tone-red" aria-label={`Needs work: ${weak.length}`}><b>{weak.length}</b><span>Needs work</span></div>
      </div>

      <div class="streak-card">
        <div class="streak-head">
          <span class="flame" aria-hidden="true">🔥</span>
          <div>
            <p class="streak-num">{streak ? `${streak}-day streak` : 'Start a streak today'}</p>
            <p class="muted">Cards reviewed in the last 7 days, both languages</p>
          </div>
        </div>
        <div class="week" role="img" aria-label={`Last 7 days: ${week.map((d) => d.count).join(', ')} cards`}>
          {week.map((d) => (
            <div key={d.date} class={`day${d.date === today ? ' today' : ''}`}>
              <div class="day-bar"><span style={{ height: `${(d.count / peak) * 100}%` }} /></div>
              <small>{d.label}</small>
            </div>
          ))}
        </div>
      </div>

      {weak.length > 0 && (
        <section class="panel" aria-label="Needs work">
          <h3>Needs work</h3>
          <ul class="list">
            {weak.slice(0, 6).map((i) => (
              <li key={i.id}>
                <div class="grow">
                  <div class="strong">{i.text}</div>
                  <small class="muted">{i.romanization ? `${i.romanization} · ` : ''}{i.meaning}</small>
                </div>
                <button class="icon" aria-label={`Play ${i.text}`} onClick={() => void playItem(i)}><Icon name="play" size={18} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section class="panel" aria-label="By topic">
        <h3>By topic</h3>
        <ul class="topics">
          {TILE_ORDER.map((s) => {
            const inTopic = items.filter((i) => i.situation === s);
            const n = inTopic.filter((i) => known(i.id)).length;
            const info = SITUATION_INFO[s];
            return (
              <li key={s}>
                <span class={`topic-icon tone-${info.tone}`} aria-hidden="true">{info.emoji[lang]}</span>
                <div class="grow">
                  <div class="topic-line"><span>{info.label}</span><small class="muted">{n} / {inTopic.length}</small></div>
                  <div class="meter" role="progressbar" aria-label={`${info.label}: ${n} of ${inTopic.length} learned`}
                    aria-valuemin={0} aria-valuemax={inTopic.length} aria-valuenow={n}>
                    <span class={`tone-${info.tone}-fill`} style={{ width: `${inTopic.length ? (n / inTopic.length) * 100 : 0}%` }} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section class="panel backup">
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
    </section>
  );
}
