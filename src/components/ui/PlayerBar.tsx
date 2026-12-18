import type { ReactNode } from 'react';
import type { TrackInfo } from '../../types';
import { formatTime } from '../../utils/format';
import { CloseIcon, PauseIcon, PlayIcon, VolumeIcon } from './Icons';
import { Waveform } from './Waveform';

interface PlayerBarProps {
  track: TrackInfo;
  playhead: { time: number; fraction: number };
  isPlaying: boolean;
  analyzing: boolean;
  volume: number;
  onToggle: () => void;
  onSeek: (fraction: number) => void;
  onVolume: (value: number) => void;
  onReset: () => void;
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-[3px] text-[9px] font-medium uppercase tracking-[0.14em] text-white/40">
      {children}
    </span>
  );
}

export function PlayerBar({
  track,
  playhead,
  isPlaying,
  analyzing,
  volume,
  onToggle,
  onSeek,
  onVolume,
  onReset,
}: PlayerBarProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-3 pb-3 sm:px-8 sm:pb-8">
      <div className="animate-fade-up pointer-events-auto mx-auto max-w-5xl rounded-[22px] border border-white/[0.09] bg-[#0a0a12]/70 p-4 shadow-[0_30px_100px_-20px_rgba(0,0,0,0.95)] backdrop-blur-2xl sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex min-w-0 items-center gap-4 sm:w-60 sm:shrink-0">
            <button
              type="button"
              onClick={onToggle}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-gradient-to-br from-violet-400/30 to-cyan-300/20 text-white shadow-[0_0_26px_-8px_rgba(150,110,255,0.9)] transition-transform duration-200 hover:scale-105 active:scale-95"
            >
              {isPlaying ? <PauseIcon /> : <PlayIcon className="ml-0.5 h-4 w-4" />}
            </button>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-white/90">{track.name}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Chip>{formatTime(track.duration)}</Chip>
                <Chip>{track.bpm ? `${track.bpm} BPM` : analyzing ? '··· BPM' : '— BPM'}</Chip>
                <Chip>{track.key ?? (analyzing ? '···' : '—')}</Chip>
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="w-9 text-right text-[11px] tabular-nums text-white/45">
              {formatTime(playhead.time)}
            </span>
            <div className="min-w-0 flex-1">
              <Waveform peaks={track.peaks} progress={playhead.fraction} onSeek={onSeek} />
            </div>
            <span className="w-9 text-[11px] tabular-nums text-white/45">
              {formatTime(track.duration)}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <VolumeIcon className="h-4 w-4 shrink-0 text-white/35" />
            <input
              aria-label="Volume"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(event) => onVolume(Number(event.target.value))}
              className="volume-slider h-4 w-20 cursor-pointer sm:w-24"
            />
            <button
              type="button"
              onClick={onReset}
              aria-label="Remove track"
              className="flex h-8 w-8 items-center justify-center rounded-full text-white/30 transition-colors hover:bg-white/[0.06] hover:text-white/70"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
