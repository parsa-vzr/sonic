import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { clamp } from '../../utils/format';

interface WaveformProps {
  peaks: Float32Array | null;
  progress: number;
  onSeek: (fraction: number) => void;
}

const BARS = 1200;

export function Waveform({ peaks, progress, onSeek }: WaveformProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = wrapper.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx || size.width === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    element.width = Math.round(size.width * dpr);
    element.height = Math.round(size.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.width, size.height);

    const gradient = ctx.createLinearGradient(0, 0, size.width, 0);
    gradient.addColorStop(0, '#67e8f9');
    gradient.addColorStop(0.5, '#fb7185');
    gradient.addColorStop(1, '#f43f5e');
    const barWidth = size.width / BARS;
    const center = size.height / 2;

    for (let i = 0; i < BARS; i++) {
      const amplitude = peaks ? Math.max(0.045, Math.pow(peaks[i] ?? 0, 0.7)) : 0.045;
      const height = Math.max(2, amplitude * size.height * 0.92);
      ctx.fillStyle = i / BARS <= progress ? gradient : 'rgba(255,255,255,0.13)';
      ctx.fillRect(i * barWidth, center - height / 2, Math.max(0.8, barWidth * 0.6), height);
    }

    const playhead = clamp(progress, 0, 1) * size.width;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.shadowColor = 'rgba(251,113,133,0.9)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(playhead, center, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }, [peaks, progress, size]);

  const seek = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    onSeek(clamp((event.clientX - rect.left) / rect.width, 0, 1));
  };

  return (
    <div
      ref={wrapper}
      className="relative h-10 w-full cursor-pointer"
      style={{ touchAction: 'none' }}
      onPointerDown={(event) => {
        dragging.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        seek(event);
      }}
      onPointerMove={(event) => {
        if (dragging.current) seek(event);
      }}
      onPointerUp={(event) => {
        dragging.current = false;
        event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={() => {
        dragging.current = false;
      }}
    >
      <canvas ref={canvas} className="block h-full w-full" />
    </div>
  );
}
