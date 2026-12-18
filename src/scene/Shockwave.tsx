import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { AudioEngine } from '../audio/AudioEngine';

const RING_COUNT = 3;

/** Expanding, camera-facing rings that fire on detected beats. */
export function Shockwave({ engine }: { engine: AudioEngine }) {
  const rings = useRef<Array<THREE.Mesh | null>>([]);
  const materials = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const elapsed = useRef(10);

  useFrame((state, delta) => {
    if (engine.frame.beat > 0.85) elapsed.current = 0;
    elapsed.current += delta;

    for (let i = 0; i < RING_COUNT; i++) {
      const mesh = rings.current[i];
      const material = materials.current[i];
      if (!mesh || !material) continue;
      const age = elapsed.current - i * 0.14;
      mesh.visible = age >= 0 && age < 0.95;
      if (!mesh.visible) continue;
      const sub = engine.frame.sub;
      mesh.scale.setScalar(1.22 + age * (1.7 + sub * 1.4));
      mesh.quaternion.copy(state.camera.quaternion);
      material.opacity = (1 - age / 0.95) ** 2 * (0.2 + engine.frame.beat * 0.3 + sub * 0.35);
    }
  });

  return (
    <>
      {Array.from({ length: RING_COUNT }, (_, i) => (
        <mesh
          key={i}
          ref={(element) => {
            rings.current[i] = element;
          }}
        >
          <ringGeometry args={[1.38, 1.415, 96]} />
          <meshBasicMaterial
            ref={(element) => {
              materials.current[i] = element;
            }}
            color={i === 1 ? '#67e8f9' : '#fb7185'}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </>
  );
}
