# Sonic

A single-page, audio-reactive 3D liquid sculpture built with Vite, React, TypeScript, React Three Fiber, custom GLSL and the Web Audio API.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

Drop an audio file anywhere on the page (or use the file picker). Playback, seeking, volume, waveform, duration, BPM and musical key are detected locally — nothing is uploaded.

## Structure

- `src/audio/AudioEngine.ts` — Web Audio graph, playback, per-frame analyser sampling.
- `src/audio/analysis.worker.ts` — off-thread waveform peaks, tempo, key, energy/brightness and mood detection.
- `src/hooks/useAudio.ts` — engine lifecycle and throttled UI state.
- `src/scene/` — Canvas, orbiting sculpture, expanding beat shockwaves, dust field and per-frame audio sampler.
- `src/scene/shaders/liquid.ts` — GPU vertex deformation, iridescent chrome and glow shaders.
- `src/scene/ReactiveWorld.tsx` + `shaders/world.ts` — mood-tinted audio-reactive nebula wallpaper with stars and beat rings.
- `src/components/ui/DancingCharacter.tsx` — beat-driven cartoon dancers: a phonk demon, a neon cat and a dream slime.
- `src/components/ui/` — upload, transport, waveform and status UI.

## Performance notes

- Audio data is read into a mutable frame object once per rendered frame; React state only updates at ~20 Hz for the time label.
- Deformation, normals, reflection and iridescence are computed entirely in GLSL; geometries, materials and uniforms are created once and reused.
- Decoding and track analysis run off the main thread (native `decodeAudioData` + module worker).
- Device pixel ratio is capped, and a CSS orb fallback is shown when WebGL is unavailable.
- Dancers animate by writing transforms directly to DOM/SVG nodes in a RAF loop — no React renders per beat.
