/**
 * Look for a new version whenever the app comes back to the front (iPhone
 * resumes a home-screen app instead of reloading it) and every half hour.
 * When one is found, registerSW (autoUpdate) reloads the page onto it.
 */
export function watchForUpdates(reg: { update(): Promise<unknown> }): () => void {
  const check = () => { reg.update().catch(() => { /* offline: try again next time */ }); };
  const onVisible = () => { if (document.visibilityState === 'visible') check(); };
  document.addEventListener('visibilitychange', onVisible);
  const timer = setInterval(check, 30 * 60 * 1000);
  return () => { document.removeEventListener('visibilitychange', onVisible); clearInterval(timer); };
}
