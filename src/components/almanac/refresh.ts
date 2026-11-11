import { getNextShanghaiMidnight } from '../../lib/almanac';

/** Re-arm against the next Beijing midnight; visibility events cover sleeping devices. */
export function watchAlmanacClock(onTick: (now: Date) => void, active = true): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tick = () => {
    if (timer) clearTimeout(timer);
    const now = new Date();
    if (!document.hidden && active) onTick(now);
    let delay = 60_000;
    try {
      const untilMidnight = getNextShanghaiMidnight(now).getTime() - now.getTime() + 250;
      delay = Math.max(250, Math.min(untilMidnight, 60_000));
    } catch {
      // An invalid/out-of-range device clock must not crash the entire study app.
      // Retry periodically so correcting the system clock recovers automatically.
    }
    timer = setTimeout(tick, delay);
  };
  const foreground = () => { if (!document.hidden) tick(); };
  window.addEventListener('focus', foreground);
  window.addEventListener('pageshow', foreground);
  document.addEventListener('visibilitychange', foreground);
  tick();
  return () => {
    if (timer) clearTimeout(timer);
    window.removeEventListener('focus', foreground);
    window.removeEventListener('pageshow', foreground);
    document.removeEventListener('visibilitychange', foreground);
  };
}
