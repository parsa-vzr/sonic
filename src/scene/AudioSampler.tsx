import { useFrame } from '@react-three/fiber';
import type { AudioEngine } from '../audio/AudioEngine';

/** Runs before the visual components so every shader reads the same frame. */
export function AudioSampler({ engine }: { engine: AudioEngine }) {
  useFrame((_, delta) => engine.sample(Math.min(delta, 0.1)), -10);
  return null;
}
