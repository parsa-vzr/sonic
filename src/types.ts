export type Mood = 'phonk' | 'neon' | 'dream';

/** Mutable, per-frame audio state. Written once per frame, read by the GPU scene. */
export interface AudioFrame {
  bass: number;
  sub: number;
  mid: number;
  treble: number;
  level: number;
  beat: number;
  freq: Uint8Array<ArrayBuffer>;
  time: Uint8Array<ArrayBuffer>;
}

export interface TrackInfo {
  name: string;
  duration: number;
  peaks: Float32Array | null;
  bpm: number | null;
  key: string | null;
  mood: Mood | null;
}

export interface AnalysisResult {
  peaks: Float32Array;
  bpm: number | null;
  key: string | null;
  mood: Mood;
}
