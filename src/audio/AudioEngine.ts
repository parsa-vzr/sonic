import type { AudioFrame } from '../types';
import { clamp } from '../utils/format';

/**
 * Owns the Web Audio graph. Audio decoding and FFT run in native code (off the
 * JS main thread); this class only produces a handful of smoothed scalars each
 * frame, which the renderer reads directly from `frame` — no React updates.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gain: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private buffer: AudioBuffer | null = null;

  private offset = 0;
  private startTime = 0;
  private beatCooldown = 0;
  private bassAverage = 0;
  private previousBass = 0;
  private volume = 0.85;

  readonly frame: AudioFrame = {
    bass: 0,
    sub: 0,
    mid: 0,
    treble: 0,
    level: 0,
    beat: 0,
    freq: new Uint8Array(0),
    time: new Uint8Array(0),
  };

  isPlaying = false;
  duration = 0;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) throw new Error('Web Audio is not supported by this browser.');

      const ctx = new Ctor();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.68;
      analyser.minDecibels = -92;
      analyser.maxDecibels = -12;

      const gain = ctx.createGain();
      gain.gain.value = this.volume;

      gain.connect(analyser);
      analyser.connect(ctx.destination);

      this.ctx = ctx;
      this.analyser = analyser;
      this.gain = gain;
      this.frame.freq = new Uint8Array(analyser.frequencyBinCount);
      this.frame.time = new Uint8Array(analyser.fftSize);
    }
    return this.ctx;
  }

  async load(file: File): Promise<AudioBuffer> {
    this.stopSource();
    const ctx = this.ensureContext();
    const data = await file.arrayBuffer();
    // decodeAudioData detaches the buffer, so hand it a copy.
    const buffer = await ctx.decodeAudioData(data.slice(0));
    this.buffer = buffer;
    this.duration = buffer.duration;
    this.offset = 0;
    this.resetFrame();
    return buffer;
  }

  async play(): Promise<void> {
    if (!this.buffer || this.isPlaying) return;
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') await ctx.resume();
    this.startSource();
  }

  private startSource(): void {
    if (!this.buffer || !this.ctx || !this.gain) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffer;
    source.connect(this.gain);
    source.start(0, clamp(this.offset, 0, Math.max(0, this.duration - 0.001)));
    this.startTime = this.ctx.currentTime - this.offset;
    this.source = source;
    this.isPlaying = true;
  }

  private stopSource(): void {
    if (this.source) {
      try {
        this.source.stop();
      } catch {
        /* already stopped */
      }
      this.source.disconnect();
      this.source = null;
    }
    this.isPlaying = false;
  }

  pause(): void {
    if (!this.isPlaying) return;
    this.offset = this.currentTime();
    this.stopSource();
  }

  toggle(): Promise<void> {
    if (this.isPlaying) {
      this.pause();
      return Promise.resolve();
    }
    return this.play();
  }

  seek(fraction: number): void {
    if (!this.buffer) return;
    const wasPlaying = this.isPlaying;
    this.stopSource();
    this.offset = clamp(fraction, 0, 1) * this.duration;
    if (wasPlaying) this.startSource();
  }

  setVolume(value: number): void {
    this.volume = clamp(value, 0, 1);
    if (this.gain && this.ctx) {
      this.gain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  currentTime(): number {
    if (!this.isPlaying || !this.ctx) return this.offset;
    return clamp(this.ctx.currentTime - this.startTime, 0, this.duration);
  }

  private resetFrame(): void {
    const f = this.frame;
    f.bass = f.sub = f.mid = f.treble = f.level = f.beat = 0;
    this.bassAverage = 0;
    this.previousBass = 0;
    this.beatCooldown = 0;
  }

  /** Sample the analyser once per rendered frame. Cheap, allocation-free. */
  sample(delta: number): void {
    const analyser = this.analyser;
    if (!analyser) return;
    const f = this.frame;
    analyser.getByteFrequencyData(f.freq);
    analyser.getByteTimeDomainData(f.time);

    const binHz = (this.ctx?.sampleRate ?? 44100) / analyser.fftSize;
    const band = (fromHz: number, toHz: number): number => {
      const lo = Math.max(1, Math.floor(fromHz / binHz));
      const hi = Math.min(f.freq.length - 1, Math.ceil(toHz / binHz));
      let sum = 0;
      for (let i = lo; i <= hi; i++) sum += f.freq[i];
      return sum / ((hi - lo + 1) * 255);
    };

    const sub = band(20, 80);
    const bass = band(24, 220);
    const mid = band(220, 2200);
    const treble = band(2200, 11000);

    let sq = 0;
    for (let i = 0; i < f.time.length; i += 2) {
      const v = (f.time[i] - 128) / 128;
      sq += v * v;
    }
    const rms = Math.sqrt(sq / (f.time.length / 2));

    const ease = Math.min(1, delta * 16);
    f.sub += (sub - f.sub) * ease;
    f.bass += (bass - f.bass) * ease;
    f.mid += (mid - f.mid) * ease;
    f.treble += (treble - f.treble) * ease;
    f.level += (Math.min(1, rms * 2.4) - f.level) * ease;

    // Onset flux catches kicks even when the sub-bass is sustained, which is
    // exactly how phonk and trap mixes behave.
    const bassFlux = Math.max(0, bass - this.previousBass);
    this.previousBass = bass;
    this.bassAverage += (bass - this.bassAverage) * Math.min(1, delta * 1.2);
    this.beatCooldown -= delta;
    if (bassFlux > 0.022 && bass > this.bassAverage * 1.06 + 0.025 && this.beatCooldown <= 0) {
      f.beat = Math.min(1.5, 0.65 + bassFlux * 4 + sub * 0.6);
      this.beatCooldown = 0.11;
    }
    f.beat = Math.max(0, f.beat - delta * 3.2);
  }

  dispose(): void {
    this.stopSource();
    this.gain?.disconnect();
    this.analyser?.disconnect();
    void this.ctx?.close();
    this.ctx = null;
    this.analyser = null;
    this.gain = null;
    this.buffer = null;
    this.resetFrame();
    this.duration = 0;
    this.offset = 0;
  }
}
