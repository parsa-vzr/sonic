/**
 * Off-main-thread track analysis: waveform peaks, tempo, key and mood.
 * Runs once per loaded file. The main thread transfers a downsampled mono
 * buffer here and gets back a few tiny values/arrays.
 */

import type { Mood } from '../types';

interface Request {
  samples: Float32Array;
  sampleRate: number;
}
interface Response {
  peaks: Float32Array;
  bpm: number | null;
  key: string | null;
  mood: Mood;
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Request>) => void) | null;
  postMessage: (message: Response, transfer?: Transferable[]) => void;
};

const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

function computePeaks(samples: Float32Array, count: number): Float32Array {
  const peaks = new Float32Array(count);
  const block = Math.max(1, Math.floor(samples.length / count));
  let max = 1e-8;
  for (let b = 0; b < count; b++) {
    const start = b * block;
    const end = Math.min(samples.length, start + block);
    let peak = 0;
    for (let i = start; i < end; i++) {
      const value = Math.abs(samples[i]);
      if (value > peak) peak = value;
    }
    peaks[b] = peak;
    if (peak > max) max = peak;
  }
  for (let i = 0; i < count; i++) peaks[i] /= max;
  return peaks;
}

function estimateBpm(
  samples: Float32Array,
  sampleRate: number,
): { bpm: number | null; energy: number } {
  const frame = 1024;
  const hop = 512;
  const fps = sampleRate / hop;
  const energies: number[] = [];
  for (let i = 0; frame + i <= samples.length; i += hop) {
    let sum = 0;
    for (let j = 0; j < frame; j++) sum += samples[i + j] * samples[i + j];
    energies.push(Math.sqrt(sum / frame));
  }
  if (energies.length < 32) return { bpm: null, energy: 0 };

  const flux = new Float32Array(energies.length);
  let mean = 0;
  for (let i = 1; i < energies.length; i++) {
    flux[i] = Math.max(0, energies[i] - energies[i - 1]);
    mean += flux[i];
  }
  mean /= energies.length;
  let variance = 0;
  for (let i = 0; i < flux.length; i++) variance += (flux[i] - mean) ** 2;
  const std = Math.sqrt(variance / flux.length) || 1;
  for (let i = 0; i < flux.length; i++) flux[i] = (flux[i] - mean) / std;

  const scoreAt = (bpm: number): number => {
    const lag = Math.round((60 / bpm) * fps);
    if (lag < 1 || lag >= flux.length - 1) return -Infinity;
    let sum = 0;
    const count = flux.length - lag;
    for (let i = 0; i < count; i++) sum += flux[i] * flux[i + lag];
    // Mild preference for tempos near the centre of the search range.
    const weight = 1 - 0.12 * Math.abs(bpm - 120) / 120;
    return (sum / count) * weight;
  };

  let best = -Infinity;
  let bestBpm = 0;
  for (let bpm = 60; bpm <= 180; bpm += 0.5) {
    const score = scoreAt(bpm);
    if (score > best) {
      best = score;
      bestBpm = bpm;
    }
  }
  // Onset autocorrelation often locks onto half-tempo. Prefer the octave up
  // when it explains the signal almost as well.
  const doubled = bestBpm * 2;
  if (doubled <= 180 && scoreAt(doubled) > best * 0.88) bestBpm = doubled;

  const energy = energies.reduce((sum, value) => sum + value, 0) / energies.length;
  return { bpm: best > 0.06 ? Math.round(bestBpm) : null, energy };
}

function classifyMood(
  bpm: number | null,
  energy: number,
  brightness: number,
  bassRatio: number,
): Mood {
  const tempo = bpm ?? 100;
  // Fast, loud and bass-heavy reads as phonk; bright/upbeat reads as neon;
  // slow or soft tracks drift into a dreamy world.
  if (tempo >= 124 && energy > 0.09 && bassRatio > 0.42) return 'phonk';
  if (tempo >= 104 && brightness > 0.11) return 'neon';
  if (tempo < 98 || energy < 0.09 || brightness < 0.09) return 'dream';
  return 'neon';
}

function fft(real: Float32Array, imag: Float32Array): void {
  const n = real.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = real[i];
      real[i] = real[j];
      real[j] = tr;
      const ti = imag[i];
      imag[i] = imag[j];
      imag[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = (-2 * Math.PI) / len;
    const wlenR = Math.cos(angle);
    const wlenI = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let wr = 1;
      let wi = 0;
      const half = len >> 1;
      for (let k = 0; k < half; k++) {
        const a = i + k;
        const b = a + half;
        const vr = real[b] * wr - imag[b] * wi;
        const vi = real[b] * wi + imag[b] * wr;
        real[b] = real[a] - vr;
        imag[b] = imag[a] - vi;
        real[a] += vr;
        imag[a] += vi;
        const nextR = wr * wlenR - wi * wlenI;
        wi = wr * wlenI + wi * wlenR;
        wr = nextR;
      }
    }
  }
}

function analyzeSpectrum(
  samples: Float32Array,
  sampleRate: number,
): { key: string | null; brightness: number; bassRatio: number } {
  const size = 4096;
  if (samples.length < size) return { key: null, brightness: 0, bassRatio: 0 };
  const chroma = new Float32Array(12);
  const real = new Float32Array(size);
  const imag = new Float32Array(size);
  const step = Math.max(size, Math.floor(samples.length / 110));

  let frames = 0;
  let weightedFrequency = 0;
  let totalMagnitude = 0;
  let lowMagnitude = 0;
  let highMagnitude = 0;
  for (let start = 0; start + size <= samples.length; start += step) {
    for (let i = 0; i < size; i++) {
      real[i] = samples[start + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1)));
      imag[i] = 0;
    }
    fft(real, imag);
    for (let k = 2; k < size / 2; k++) {
      const freq = (k * sampleRate) / size;
      if (freq < 55 || freq > 5000) continue;
      const magnitude = real[k] * real[k] + imag[k] * imag[k];
      if (!Number.isFinite(magnitude)) continue;
      const pitch = 69 + 12 * Math.log2(freq / 440);
      const classIndex = ((Math.round(pitch) % 12) + 12) % 12;
      chroma[classIndex] += magnitude;
      weightedFrequency += freq * magnitude;
      totalMagnitude += magnitude;
      if (freq < 220) lowMagnitude += magnitude;
      else highMagnitude += magnitude;
    }
    frames++;
  }
  if (!frames) return { key: null, brightness: 0, bassRatio: 0 };

  const brightness = totalMagnitude > 0 ? weightedFrequency / totalMagnitude / 5000 : 0;
  const bassRatio =
    lowMagnitude + highMagnitude > 0 ? lowMagnitude / (lowMagnitude + highMagnitude) : 0;

  let peak = 0;
  for (let i = 0; i < 12; i++) peak = Math.max(peak, chroma[i]);
  if (peak <= 0) return { key: null, brightness, bassRatio };
  for (let i = 0; i < 12; i++) chroma[i] /= peak;

  let bestScore = -Infinity;
  let root = 0;
  let minor = false;
  for (let r = 0; r < 12; r++) {
    for (let m = 0; m < 2; m++) {
      const profile = m ? MINOR : MAJOR;
      let dot = 0;
      let a2 = 0;
      let b2 = 0;
      for (let i = 0; i < 12; i++) {
        const a = chroma[(i + r) % 12];
        const b = profile[i];
        dot += a * b;
        a2 += a * a;
        b2 += b * b;
      }
      const score = dot / (Math.sqrt(a2 * b2) + 1e-9);
      if (score > bestScore) {
        bestScore = score;
        root = r;
        minor = m === 1;
      }
    }
  }
  const key = `${NOTES[root]} ${minor ? 'Minor' : 'Major'}`;
  return { key, brightness, bassRatio };
}

scope.onmessage = (event: MessageEvent<Request>) => {
  const { samples, sampleRate } = event.data;
  const peaks = computePeaks(samples, 1400);
  const { bpm, energy } = estimateBpm(samples, sampleRate);
  const { key, brightness, bassRatio } = analyzeSpectrum(samples, sampleRate);
  const mood = classifyMood(bpm, energy, brightness, bassRatio);
  scope.postMessage({ peaks, bpm, key, mood }, [peaks.buffer]);
};
