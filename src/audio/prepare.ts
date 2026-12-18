export const ANALYSIS_RATE = 11025;

/** Downmix + decimate once, then transfer the compact array to the worker. */
export function prepareMono(
  buffer: AudioBuffer,
  targetRate = ANALYSIS_RATE,
): { samples: Float32Array; sampleRate: number } {
  const factor = Math.max(1, Math.round(buffer.sampleRate / targetRate));
  const length = Math.floor(buffer.length / factor);
  const samples = new Float32Array(length);
  const channelCount = Math.min(buffer.numberOfChannels, 2);
  const channels: Float32Array[] = [];
  for (let c = 0; c < channelCount; c++) channels.push(buffer.getChannelData(c));

  for (let i = 0; i < length; i++) {
    const src = i * factor;
    let sum = 0;
    for (let c = 0; c < channelCount; c++) sum += channels[c][src];
    samples[i] = sum / channelCount;
  }
  return { samples, sampleRate: buffer.sampleRate / factor };
}
