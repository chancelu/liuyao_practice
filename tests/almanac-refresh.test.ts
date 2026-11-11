import { afterEach, describe, expect, it, vi } from 'vitest';
import { watchAlmanacClock } from '../src/components/almanac/refresh';

class FakeDocument extends EventTarget { hidden = false; }
const documentStub = new FakeDocument();
const windowStub = new EventTarget();

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); documentStub.hidden = false; });

function setup() {
  vi.stubGlobal('document', documentStub);
  vi.stubGlobal('window', windowStub);
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-11T15:59:58Z'));
}

describe('Beijing calendar refresh lifecycle', () => {
  it('ticks just after Shanghai midnight and re-arms without a full page reload', () => {
    setup(); const onTick = vi.fn(); const stop = watchAlmanacClock(onTick);
    expect(onTick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2_249); expect(onTick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1); expect(onTick).toHaveBeenCalledTimes(2);
    expect(onTick.mock.lastCall?.[0].toISOString()).toBe('2026-11-11T16:00:00.250Z');
    expect(vi.getTimerCount()).toBe(1); stop(); expect(vi.getTimerCount()).toBe(0);
  });
  it('checks clock at focus, restored page and visibility after sleep', () => {
    setup(); const onTick = vi.fn(); const stop = watchAlmanacClock(onTick);
    vi.setSystemTime(new Date('2026-11-12T03:00:00Z'));
    windowStub.dispatchEvent(new Event('focus'));
    expect(onTick.mock.lastCall?.[0].toISOString()).toBe('2026-11-12T03:00:00.000Z');
    vi.setSystemTime(new Date('2026-11-13T03:00:00Z'));
    windowStub.dispatchEvent(new Event('pageshow'));
    expect(onTick.mock.lastCall?.[0].toISOString()).toBe('2026-11-13T03:00:00.000Z');
    documentStub.hidden = true; const count = onTick.mock.calls.length;
    vi.advanceTimersByTime(60_000); expect(onTick).toHaveBeenCalledTimes(count);
    documentStub.hidden = false; documentStub.dispatchEvent(new Event('visibilitychange'));
    expect(onTick).toHaveBeenCalledTimes(count + 1); stop();
  });
  it('keeps a retry timer for an unsupported clock and recovers after correction', () => {
    setup(); vi.setSystemTime(new Date('2200-01-01T00:00:00Z'));
    const onTick = vi.fn();
    let stop = () => {};
    expect(() => { stop = watchAlmanacClock(onTick); }).not.toThrow();
    expect(onTick).toHaveBeenCalledTimes(1); expect(vi.getTimerCount()).toBe(1);
    vi.setSystemTime(new Date('2026-11-11T07:00:00Z'));
    windowStub.dispatchEvent(new Event('focus'));
    expect(onTick.mock.lastCall?.[0].toISOString()).toBe('2026-11-11T07:00:00.000Z');
    expect(vi.getTimerCount()).toBe(1); stop();
  });
  it('cleans timers and listeners on unmount and does no work in an inactive tab', () => {
    setup(); const onTick = vi.fn(); const stop = watchAlmanacClock(onTick, false);
    vi.advanceTimersByTime(65_000); windowStub.dispatchEvent(new Event('focus'));
    expect(onTick).not.toHaveBeenCalled(); stop();
    expect(vi.getTimerCount()).toBe(0);
    windowStub.dispatchEvent(new Event('pageshow')); expect(onTick).not.toHaveBeenCalled();
  });
});
