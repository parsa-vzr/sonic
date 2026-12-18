import { useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';
import type { AudioEngine } from '../../audio/AudioEngine';
import type { Mood } from '../../types';

interface Parts {
  body: SVGGElement | null;
  armL: SVGGElement | null;
  armR: SVGGElement | null;
  eyes: SVGGElement | null;
}

const LABELS: Record<Mood, string> = {
  phonk: 'Phonk · lil demon',
  neon: 'Neon · cool cat',
  dream: 'Dream · tiny slime',
};

function Demon({ parts }: { parts: MutableRefObject<Parts> }) {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full overflow-visible">
      <path d="M90 90 Q112 92 108 72" fill="none" stroke="#2a0716" strokeWidth="8" strokeLinecap="round" />
      <path d="M108 72 l10 -10 -2 16 Z" fill="#ff4d6d" stroke="#2a0716" strokeWidth="2" />
      <path d="M38 70 L16 52 L34 84 Z M82 70 L104 52 L86 84 Z" fill="#7c3aed" stroke="#2a0716" strokeWidth="2.5" />
      <g ref={(element) => (parts.current.armL = element)}>
        <path d="M42 68 L26 84" stroke="#2a0716" strokeWidth="12" strokeLinecap="round" />
        <path d="M42 68 L26 84" stroke="#ff4d6d" strokeWidth="7" strokeLinecap="round" />
      </g>
      <g ref={(element) => (parts.current.armR = element)}>
        <path d="M78 68 L94 84" stroke="#2a0716" strokeWidth="12" strokeLinecap="round" />
        <path d="M78 68 L94 84" stroke="#ff4d6d" strokeWidth="7" strokeLinecap="round" />
      </g>
      <path d="M42 62 h36 l6 38 h-48 Z" fill="#ff4d6d" stroke="#2a0716" strokeWidth="3" strokeLinejoin="round" />
      <path d="M40 26 L34 7 L54 20 Z M80 26 L86 7 L66 20 Z" fill="#ffd166" stroke="#2a0716" strokeWidth="2.5" strokeLinejoin="round" />
      <g ref={(element) => (parts.current.body = element)}>
        <circle cx="60" cy="44" r="26" fill="#ff4d6d" stroke="#2a0716" strokeWidth="3" />
        <g ref={(element) => (parts.current.eyes = element)}>
          <ellipse cx="50" cy="42" rx="7" ry="9" fill="#fff6e5" />
          <ellipse cx="70" cy="42" rx="7" ry="9" fill="#fff6e5" />
          <circle cx="52" cy="44" r="3.4" fill="#2a0716" />
          <circle cx="72" cy="44" r="3.4" fill="#2a0716" />
        </g>
        <path d="M42 34 q8 -5 15 -1 M65 33 q8 -4 15 1" fill="none" stroke="#2a0716" strokeWidth="3" strokeLinecap="round" />
        <path d="M47 55 q13 12 26 0" fill="none" stroke="#2a0716" strokeWidth="3" strokeLinecap="round" />
        <path d="M51 57 l3 7 3 -6 M66 57 l3 7 3 -6" fill="#fff6e5" />
      </g>
    </svg>
  );
}

function Cat({ parts }: { parts: MutableRefObject<Parts> }) {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full overflow-visible">
      <path d="M92 92 Q112 88 104 68" fill="none" stroke="#2a0716" strokeWidth="8" strokeLinecap="round" />
      <g ref={(element) => (parts.current.armL = element)}>
        <path d="M43 70 L27 86" stroke="#2a0716" strokeWidth="12" strokeLinecap="round" />
        <path d="M43 70 L27 86" stroke="#a78bfa" strokeWidth="7" strokeLinecap="round" />
      </g>
      <g ref={(element) => (parts.current.armR = element)}>
        <path d="M77 70 L93 86" stroke="#2a0716" strokeWidth="12" strokeLinecap="round" />
        <path d="M77 70 L93 86" stroke="#a78bfa" strokeWidth="7" strokeLinecap="round" />
      </g>
      <path d="M43 64 h34 l5 36 h-44 Z" fill="#a78bfa" stroke="#2a0716" strokeWidth="3" strokeLinejoin="round" />
      <g ref={(element) => (parts.current.body = element)}>
        <path d="M36 34 L32 12 L52 26 Z M84 34 L88 12 L68 26 Z" fill="#a78bfa" stroke="#2a0716" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="60" cy="48" r="27" fill="#a78bfa" stroke="#2a0716" strokeWidth="3" />
        <g ref={(element) => (parts.current.eyes = element)}>
          <rect x="39" y="40" width="42" height="16" rx="7" fill="#12101f" stroke="#2a0716" strokeWidth="2" />
          <path d="M44 44 h13 M64 44 h13" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round" />
        </g>
        <path d="M55 64 q5 5 10 0" fill="none" stroke="#2a0716" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M32 56 L16 52 M32 62 L16 64 M88 56 L104 52 M88 62 L104 64" stroke="#2a0716" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function Slime({ parts }: { parts: MutableRefObject<Parts> }) {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full overflow-visible">
      <g ref={(element) => (parts.current.armL = element)}>
        <path d="M30 76 L16 86" stroke="#2a0716" strokeWidth="10" strokeLinecap="round" />
        <path d="M30 76 L16 86" stroke="#7dd3fc" strokeWidth="6" strokeLinecap="round" />
      </g>
      <g ref={(element) => (parts.current.armR = element)}>
        <path d="M90 76 L104 86" stroke="#2a0716" strokeWidth="10" strokeLinecap="round" />
        <path d="M90 76 L104 86" stroke="#7dd3fc" strokeWidth="6" strokeLinecap="round" />
      </g>
      <g ref={(element) => (parts.current.body = element)}>
        <path
          d="M20 92 Q15 52 40 36 Q60 22 80 36 Q105 52 100 92 Q99 104 84 104 L36 104 Q21 104 20 92 Z"
          fill="#a5b4fc"
          stroke="#2a0716"
          strokeWidth="3"
        />
        <path d="M32 52 q10 -14 24 -14" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.55" />
        <g ref={(element) => (parts.current.eyes = element)}>
          <path d="M44 50 l2.5 6 6.5 0 -5 4 2 6 -6 -4 -6 4 2 -6 -5 -4 6.5 0 Z" fill="#fff6e5" />
          <path d="M76 50 l2.5 6 6.5 0 -5 4 2 6 -6 -4 -6 4 2 -6 -5 -4 6.5 0 Z" fill="#fff6e5" />
        </g>
        <circle cx="36" cy="70" r="4" fill="#f9a8d4" opacity="0.8" />
        <circle cx="84" cy="70" r="4" fill="#f9a8d4" opacity="0.8" />
        <path d="M54 74 q6 6 12 0" fill="none" stroke="#2a0716" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** A small cartoon dancer whose motion is driven by the live audio frame. */
export function DancingCharacter({ engine, mood }: { engine: AudioEngine; mood: Mood }) {
  const root = useRef<HTMLDivElement>(null);
  const parts = useRef<Parts>({ body: null, armL: null, armR: null, eyes: null });

  useEffect(() => {
    let raf = 0;
    let previous = performance.now();
    let bounce = 0;
    let phase = 0;
    let blink = 3;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const delta = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      const frame = engine.frame;
      if (frame.beat > 0.85) bounce = 1;
      bounce = Math.max(0, bounce - delta * 3.4);
      phase += delta * (2 + frame.bass * 5);
      blink -= delta;
      if (blink < 0) blink = 2.5 + Math.random() * 3;

      if (root.current) {
        root.current.style.transform = `translate3d(0, ${(-bounce * (18 + frame.sub * 22) - frame.level * 7).toFixed(2)}px, 0) scale(${(1 + bounce * 0.14 + frame.sub * 0.12 + frame.bass * 0.06).toFixed(3)}) rotate(${(Math.sin(phase * 2) * (4 + frame.beat * 10 + frame.sub * 8)).toFixed(2)}deg)`;
      }
      const swing = 35 + bounce * 55 + frame.mid * 25;
      parts.current.body?.setAttribute('transform', `rotate(${(Math.sin(phase) * 7).toFixed(2)} 60 70)`);
      parts.current.armL?.setAttribute('transform', `rotate(${(-swing + Math.sin(phase * 2) * 12).toFixed(2)} 42 68)`);
      parts.current.armR?.setAttribute('transform', `rotate(${(swing - Math.sin(phase * 2) * 12).toFixed(2)} 78 68)`);
      if (parts.current.eyes) {
        parts.current.eyes.setAttribute(
          'transform',
          blink < 0.12 ? 'translate(60 50) scale(1 0.1) translate(-60 -50)' : '',
        );
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engine]);

  return (
    <div className="animate-fade-in pointer-events-none absolute bottom-44 right-5 z-10 flex flex-col items-center gap-2 sm:bottom-52 sm:right-12">
      <div ref={root} className="h-32 w-32 drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)] sm:h-40 sm:w-40">
        {mood === 'phonk' ? (
          <Demon parts={parts} />
        ) : mood === 'neon' ? (
          <Cat parts={parts} />
        ) : (
          <Slime parts={parts} />
        )}
      </div>
      <span className="rounded-full border border-white/10 bg-black/40 px-3 py-1 text-[9px] font-medium uppercase tracking-[0.2em] text-white/50 backdrop-blur-xl">
        {LABELS[mood]}
      </span>
    </div>
  );
}
