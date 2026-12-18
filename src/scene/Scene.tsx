import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { AudioEngine } from '../audio/AudioEngine';
import type { Mood } from '../types';
import { AudioSampler } from './AudioSampler';
import { DustField } from './DustField';
import { LiquidSculpture } from './LiquidSculpture';
import { ReactiveWorld } from './ReactiveWorld';
import { Shockwave } from './Shockwave';

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function WebGLFallback() {
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden">
      <div className="animate-orb-drift h-[46vmin] w-[46vmin] rounded-full bg-[radial-gradient(circle_at_32%_28%,#7de9ff_0%,#6a4bff_28%,#a2178f_55%,#160b32_82%,#05050c_100%)] opacity-80 blur-[2px] shadow-[0_0_140px_40px_rgba(86,40,200,0.28)]" />
      <p className="absolute bottom-32 text-[10px] uppercase tracking-[0.28em] text-white/30">
        WebGL unavailable — static preview
      </p>
    </div>
  );
}

export function Scene({ engine, mood }: { engine: AudioEngine; mood: Mood | null }) {
  const webgl = useMemo(supportsWebGL, []);
  if (!webgl) return <WebGLFallback />;

  return (
    <div className="absolute inset-0">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 5.4], fov: 42, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <AudioSampler engine={engine} />
        <ReactiveWorld engine={engine} mood={mood} />
        <LiquidSculpture engine={engine} />
        <Shockwave engine={engine} />
        <DustField engine={engine} />
        <OrbitControls
          enablePan={false}
          enableZoom
          minDistance={3.8}
          maxDistance={8}
          enableDamping
          dampingFactor={0.06}
          autoRotate
          autoRotateSpeed={0.35}
          minPolarAngle={Math.PI * 0.22}
          maxPolarAngle={Math.PI * 0.78}
        />
      </Canvas>
    </div>
  );
}
