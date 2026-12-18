import { useEffect, useRef } from 'react';
import type { AudioEngine } from '../../audio/AudioEngine';

/** Full-screen light bloom that swells with sub-bass and flashes on kicks. */
export function BassPulse({ engine }: { engine: AudioEngine }) {
  const bloom = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    let previous = performance.now();
    let flash = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const delta = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      const frame = engine.frame;
      if (frame.beat > 0.85) flash = 1;
      flash = Math.max(0, flash - delta * 2.6);

      if (bloom.current) {
        bloom.current.style.opacity = String(Math.min(0.6, frame.sub * 0.3 + flash * 0.28));
        bloom.current.style.transform = `scale(${(1 + frame.sub * 0.25 + flash * 0.1).toFixed(3)})`;
      }
      if (ring.current) {
        ring.current.style.opacity = String(Math.min(0.65, flash * 0.55 + frame.sub * 0.18));
        ring.current.style.transform = `translate(-50%, -50%) scale(${(1 + (1 - flash) * 0.55).toFixed(3)})`;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engine]);

  return (
    <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
      <div
        ref={bloom}
        className="absolute inset-[-25%] bg-[radial-gradient(circle_at_50%_48%,rgba(168,85,247,0.18),rgba(34,211,238,0.07)_35%,transparent_68%)] mix-blend-screen opacity-0"
      />
      <div
        ref={ring}
        className="absolute left-1/2 top-1/2 h-[72vmin] w-[72vmin] rounded-full border border-fuchsia-300/45 opacity-0 mix-blend-screen"
      />
    </div>
  );
}
