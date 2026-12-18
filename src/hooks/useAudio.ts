import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioEngine } from '../audio/AudioEngine';
import { prepareMono } from '../audio/prepare';
import { prettyName } from '../utils/format';
import type { AnalysisResult, TrackInfo } from '../types';

interface Playhead {
  time: number;
  fraction: number;
}

export function useAudio() {
  const engineRef = useRef<AudioEngine | null>(null);
  if (!engineRef.current) engineRef.current = new AudioEngine();
  const engine = engineRef.current;

  const workerRef = useRef<Worker | null>(null);
  const lastReported = useRef(-1);

  const [track, setTrack] = useState<TrackInfo | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [playhead, setPlayhead] = useState<Playhead>({ time: 0, fraction: 0 });
  const [volume, setVolumeState] = useState(0.85);
  const [error, setError] = useState<string | null>(null);

  // Progress UI is throttled to ~20 Hz; the shader reads the engine directly.
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 50) return;
      last = now;
      const time = engine.currentTime();
      const fraction = engine.duration > 0 ? time / engine.duration : 0;
      const ended = engine.isPlaying && time >= engine.duration - 0.03;
      if (ended) {
        engine.pause();
        engine.seek(0);
        setIsPlaying(false);
      }
      if (Math.abs(time - lastReported.current) > 0.045 || ended) {
        lastReported.current = ended ? -1 : time;
        setPlayhead({ time: ended ? 0 : time, fraction: ended ? 0 : fraction });
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engine]);

  useEffect(
    () => () => {
      workerRef.current?.terminate();
      engine.dispose();
    },
    [engine],
  );

  const load = useCallback(
    async (file: File) => {
      const looksLikeAudio =
        file.type.startsWith('audio/') ||
        /\.(mp3|wav|ogg|oga|flac|m4a|aac|opus|webm)$/i.test(file.name);
      if (!looksLikeAudio) {
        setError('That file does not look like audio.');
        return;
      }

      workerRef.current?.terminate();
      workerRef.current = null;
      setError(null);
      setAnalyzing(true);

      try {
        const buffer = await engine.load(file);
        setTrack({
          name: prettyName(file.name),
          duration: buffer.duration,
          peaks: null,
          bpm: null,
          key: null,
          mood: null,
        });
        lastReported.current = -1;
        setPlayhead({ time: 0, fraction: 0 });
        try {
          await engine.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }

        const { samples, sampleRate } = prepareMono(buffer);
        const worker = new Worker(new URL('../audio/analysis.worker.ts', import.meta.url), {
          type: 'module',
        });
        workerRef.current = worker;
        worker.onmessage = (event: MessageEvent<AnalysisResult>) => {
          setTrack((current) =>
            current
              ? {
                  ...current,
                  peaks: event.data.peaks,
                  bpm: event.data.bpm,
                  key: event.data.key,
                  mood: event.data.mood,
                }
              : current,
          );
          setAnalyzing(false);
          worker.terminate();
          if (workerRef.current === worker) workerRef.current = null;
        };
        worker.onerror = () => {
          setAnalyzing(false);
          worker.terminate();
          if (workerRef.current === worker) workerRef.current = null;
        };
        worker.postMessage({ samples, sampleRate }, [samples.buffer]);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Could not decode this audio file.');
        setAnalyzing(false);
      }
    },
    [engine],
  );

  const toggle = useCallback(() => {
    void engine
      .toggle()
      .then(() => setIsPlaying(engine.isPlaying))
      .catch(() => setIsPlaying(false));
  }, [engine]);

  const seek = useCallback(
    (fraction: number) => {
      engine.seek(fraction);
      lastReported.current = -1;
      setPlayhead({ time: engine.currentTime(), fraction });
    },
    [engine],
  );

  const setVolume = useCallback(
    (value: number) => {
      engine.setVolume(value);
      setVolumeState(value);
    },
    [engine],
  );

  const reset = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
    engine.dispose();
    setTrack(null);
    setIsPlaying(false);
    setAnalyzing(false);
    setError(null);
    setPlayhead({ time: 0, fraction: 0 });
  }, [engine]);

  return {
    engine,
    track,
    isPlaying,
    analyzing,
    playhead,
    volume,
    error,
    load,
    toggle,
    seek,
    setVolume,
    reset,
  };
}

export type AudioController = ReturnType<typeof useAudio>;
