import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { AudioEngine } from '../audio/AudioEngine';
import type { Mood } from '../types';
import { worldFragment, worldVertex } from './shaders/world';

const PALETTES: Record<Mood | 'idle', [string, string, string]> = {
  idle: ['#160c33', '#6d28d9', '#22d3ee'],
  phonk: ['#2a0518', '#ff2d78', '#a855f7'],
  neon: ['#07133f', '#22d3ee', '#8b5cf6'],
  dream: ['#1a0f3d', '#f9a8d4', '#67e8f9'],
};

export function ReactiveWorld({ engine, mood }: { engine: AudioEngine; mood: Mood | null }) {
  const mesh = useRef<THREE.Mesh>(null);
  const palette = PALETTES[mood ?? 'idle'];
  const targets = useRef(palette.map((color) => new THREE.Color(color)));
  const shock = useRef(10);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uBass: { value: 0 },
      uSub: { value: 0 },
      uMid: { value: 0 },
      uTreble: { value: 0 },
      uLevel: { value: 0 },
      uBeat: { value: 0 },
      uShock: { value: 10 },
      uColorA: { value: new THREE.Color(palette[0]) },
      uColorB: { value: new THREE.Color(palette[1]) },
      uColorC: { value: new THREE.Color(palette[2]) },
    }),
    // Uniform objects are created once; palette changes are eased in below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    targets.current = palette.map((color) => new THREE.Color(color));
  }, [palette]);

  useFrame((state, delta) => {
    const frame = engine.frame;
    if (frame.beat > 0.85) shock.current = 0;
    shock.current += delta;

    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uBass.value = frame.bass;
    uniforms.uSub.value = frame.sub;
    uniforms.uMid.value = frame.mid;
    uniforms.uTreble.value = frame.treble;
    uniforms.uLevel.value = frame.level;
    uniforms.uBeat.value = frame.beat;
    uniforms.uShock.value = shock.current;

    const ease = Math.min(1, delta * 1.8);
    uniforms.uColorA.value.lerp(targets.current[0], ease);
    uniforms.uColorB.value.lerp(targets.current[1], ease);
    uniforms.uColorC.value.lerp(targets.current[2], ease);

    if (mesh.current) mesh.current.position.copy(state.camera.position);
  });

  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={-1}>
      <sphereGeometry args={[45, 32, 24]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={worldVertex}
        fragmentShader={worldFragment}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}
