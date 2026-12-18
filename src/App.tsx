import { useEffect, useRef, useState } from 'react';
import { BassPulse } from './components/ui/BassPulse';
import { DancingCharacter } from './components/ui/DancingCharacter';
import { PlayerBar } from './components/ui/PlayerBar';
import { TopBar } from './components/ui/TopBar';
import { UploadZone } from './components/ui/UploadZone';
import { useAudio } from './hooks/useAudio';
import { Scene } from './scene/Scene';

export default function App() {
  const audio = useAudio();
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const { load } = audio;

  useEffect(() => {
    const onEnter = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      dragDepth.current += 1;
      setDragging(true);
    };
    const onLeave = (event: DragEvent) => {
      event.preventDefault();
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setDragging(false);
    };
    const onOver = (event: DragEvent) => {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    };
    const onDrop = (event: DragEvent) => {
      event.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      const file = event.dataTransfer?.files?.[0];
      if (file) void load(file);
    };

    window.addEventListener('dragenter', onEnter);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('dragover', onOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onEnter);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [load]);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-ink text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_48%_38%,rgba(64,36,140,0.34),transparent_58%),radial-gradient(ellipse_at_82%_88%,rgba(10,86,128,0.2),transparent_55%),radial-gradient(ellipse_at_12%_92%,rgba(120,24,110,0.14),transparent_50%)]" />

      <Scene engine={audio.engine} mood={audio.track?.mood ?? null} />
      <BassPulse engine={audio.engine} />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-ink via-ink/70 to-transparent" />
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_180px_70px_rgba(0,0,0,0.8)]" />

      <TopBar analyzing={audio.analyzing} />

      {audio.track ? (
        <PlayerBar
          track={audio.track}
          playhead={audio.playhead}
          isPlaying={audio.isPlaying}
          analyzing={audio.analyzing}
          volume={audio.volume}
          onToggle={audio.toggle}
          onSeek={audio.seek}
          onVolume={audio.setVolume}
          onReset={audio.reset}
        />
      ) : (
        <UploadZone onFile={(file) => void load(file)} error={audio.error} />
      )}

      {audio.track?.mood && <DancingCharacter engine={audio.engine} mood={audio.track.mood} />}

      {audio.track && audio.error && (
        <div className="pointer-events-none absolute left-1/2 top-24 z-30 -translate-x-1/2 rounded-full border border-rose-300/20 bg-rose-500/10 px-4 py-2 text-[12px] text-rose-200/90 backdrop-blur-xl">
          {audio.error}
        </div>
      )}

      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-40 grid place-items-center bg-ink/75 backdrop-blur-md">
          <div className="rounded-3xl border border-dashed border-violet-300/40 px-16 py-14 text-center">
            <div className="text-lg font-medium tracking-tight text-white/90">Drop to visualize</div>
            <div className="mt-2 text-[11px] uppercase tracking-[0.24em] text-white/35">
              Release your audio file
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
