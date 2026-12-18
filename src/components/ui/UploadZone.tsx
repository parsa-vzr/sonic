import { useRef } from 'react';
import { AudioIcon } from './Icons';

interface UploadZoneProps {
  onFile: (file: File) => void;
  error: string | null;
}

export function UploadZone({ onFile, error }: UploadZoneProps) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-5">
      <div className="animate-fade-up pointer-events-auto w-full max-w-md rounded-3xl border border-white/[0.09] bg-[#080811]/65 px-7 py-9 text-center shadow-[0_30px_90px_-30px_rgba(0,0,0,0.9)] backdrop-blur-2xl sm:px-10 sm:py-11">
        <div className="relative mx-auto mb-7 flex h-14 w-14 items-center justify-center">
          <span className="absolute inset-0 rounded-2xl bg-gradient-to-br from-violet-500/40 to-cyan-400/30 blur-xl" />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04] text-violet-200">
            <AudioIcon className="h-6 w-6" />
          </span>
        </div>

        <h1 className="text-xl font-medium tracking-tight text-white sm:text-2xl">
          Drop a track to begin
        </h1>
        <p className="mx-auto mt-3 max-w-xs text-[13px] leading-relaxed text-white/40">
          Your music becomes a living sculpture of light, shaped by every beat.
        </p>

        <button
          type="button"
          onClick={() => input.current?.click()}
          className="mt-8 inline-flex h-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] px-6 text-[12px] font-medium tracking-wide text-white/90 transition-all duration-300 hover:border-violet-300/40 hover:bg-white/[0.12] hover:shadow-[0_0_30px_-6px_rgba(140,100,255,0.7)] focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/60"
        >
          Choose an audio file
        </button>
        <input
          ref={input}
          type="file"
          accept="audio/*,.mp3,.wav,.flac,.ogg,.m4a,.opus"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onFile(file);
            event.target.value = '';
          }}
        />

        <p className="mt-6 text-[10px] uppercase tracking-[0.22em] text-white/25">
          MP3 · WAV · FLAC · OGG — processed locally
        </p>
        {error && <p className="mt-3 text-[12px] text-rose-300/80">{error}</p>}
      </div>
    </div>
  );
}
