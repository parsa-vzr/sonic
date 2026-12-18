import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { AudioEngine } from '../audio/AudioEngine';
import { glowFragment, glowVertex, liquidFragment, liquidVertex } from './shaders/liquid';

type UniformMap = Record<string, THREE.IUniform>;

export function LiquidSculpture({ engine }: { engine: AudioEngine }) {
  const group = useRef<THREE.Group>(null);
  const uniforms = useMemo<UniformMap>(
    () => ({
      uTime: { value: 0 },
      uBass: { value: 0 },
      uSub: { value: 0 },
      uMid: { value: 0 },
      uTreble: { value: 0 },
      uLevel: { value: 0 },
      uBeat: { value: 0 },
      uPointer: { value: 0 },
    }),
    [],
  );

  useFrame((state, delta) => {
    const frame = engine.frame;
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uBass.value = frame.bass;
    uniforms.uSub.value = frame.sub;
    uniforms.uMid.value = frame.mid;
    uniforms.uTreble.value = frame.treble;
    uniforms.uLevel.value = frame.level;
    uniforms.uBeat.value = frame.beat;
    uniforms.uPointer.value = THREE.MathUtils.damp(uniforms.uPointer.value, state.pointer.x, 3, delta);

    if (group.current) {
      group.current.rotation.x = THREE.MathUtils.damp(
        group.current.rotation.x,
        state.pointer.y * 0.1,
        2.5,
        delta,
      );
      const scale = 1.3 + frame.sub * 0.14 + frame.beat * 0.1 + frame.bass * 0.03;
      group.current.scale.setScalar(THREE.MathUtils.damp(group.current.scale.x, scale, 14, delta));
    }
  });

  return (
    <group ref={group} scale={1.34}>
      <mesh frustumCulled={false}>
        <icosahedronGeometry args={[1, 6]} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={liquidVertex}
          fragmentShader={liquidFragment}
        />
      </mesh>
      <mesh scale={1.19} frustumCulled={false}>
        <sphereGeometry args={[1, 64, 64]} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={glowVertex}
          fragmentShader={glowFragment}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  );
}
