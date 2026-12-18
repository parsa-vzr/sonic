/**
 * Off-main-thread track analysis: waveform peaks, tempo and musical key.
 * Runs once per loaded file. The main thread transfers a downsampled mono
 * buffer here and gets back three tiny values/arrays.
 */

interface Request {
  samples: Float32Array;
  sampleRate: number;
}
interface Response {
  peaks: Float32Array;
  bpm: number | null;
  key: string | null;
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

function estimateBpm(samples: Float32Array, sampleRate: number): number | null {
  const frame = 1024;
  const hop = 512;
  const fps = sampleRate / hop;
  const energies: number[] = [];
  for (let i = 0; frame + i <= samples.length; i += hop) {
    let sum = 0;
    for (let j = 0; j < frame; j++) sum += samples[i + j] * samples[i + j];
    energies.push(Math.sqrt(sum / frame));
  }
  if (energies.length < 32) return null;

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

  let best = -Infinity;
  let bestBpm = 0;
  for (let bpm = 60; bpm <= 180; bpm += 0.5) {
    const lag = Math.round((60 / bpm) * fps);
    if (lag < 1 || lag >= flux.length - 1) continue;
    let sum = 0;
    const count = flux.length - lag;
    for (let i = 0; i < count; i++) sum += flux[i] * flux[i + lag];
    // Mild preference for tempos near the centre of the search range.
    const weight = 1 - 0.12 * Math.abs(bpm - 120) / 120;
    const score = (sum / count) * weight;
    if (score > best) {
      best = score;
      bestBpm = bpm;
    }
  }
  return best > 0.06 ? Math.round(bestBpm) : null;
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

function estimateKey(samples: Float32Array, sampleRate: number): string | null {
  const size = 4096;
  if (samples.length < size) return null;
  const chroma = new Float32Array(12);
  const real = new Float32Array(size);
  const imag = new Float32Array(size);
  const step = Math.max(size, Math.floor(samples.length / 110));

  let frames = 0;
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
    }
    frames++;
  }
  if (!frames) return null;

  let peak = 0;
  for (let i = 0; i < 12; i++) peak = Math.max(peak, chroma[i]);
  if (peak <= 0) return null;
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
  return `${NOTES[root]} ${minor ? 'Minor' : 'Major'}`;
}

scope.onmessage = (event: MessageEvent<Request>) => {
  const { samples, sampleRate } = event.data;
  const peaks = computePeaks(samples, 1400);
  const bpm = estimateBpm(samples, sampleRate);
  const key = estimateKey(samples, sampleRate);
  scope.postMessage({ peaks, bpm, key }, [peaks.buffer]);
};
