export const worldVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const worldFragment = /* glsl */ `
uniform float uTime;
uniform float uBass;
uniform float uSub;
uniform float uMid;
uniform float uTreble;
uniform float uLevel;
uniform float uBeat;
uniform float uShock;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;

varying vec3 vDir;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
        mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
        mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z
  );
}

void main() {
  vec3 dir = normalize(vDir);
  float t = uTime * 0.07;

  float clouds = noise(dir * 2.4 + vec3(t * 0.4, t * 0.12, -t * 0.3));
  float waves = sin(dir.x * 4.0 + t * 1.2) * sin(dir.y * 5.0 - t * 0.8) * sin(dir.z * 4.0 + t * 0.6);
  float field = clouds * 0.65 + waves * 0.35;

  vec3 col = vec3(0.003, 0.003, 0.010);
  col = mix(col, uColorA, smoothstep(0.12, 0.82, field) * (0.5 + uBass * 0.4 + uSub * 0.35));
  col = mix(col, uColorB, pow(max(field, 0.0), 2.2) * (0.22 + uMid * 0.4));
  col = mix(col, uColorC, smoothstep(0.35, 1.0, dir.y) * 0.16);

  float aurora = pow(max(sin(dir.y * 12.0 + field * 7.0 + uTime * 0.25) * 0.5 + 0.5, 0.0), 12.0);
  col += uColorC * aurora * (0.04 + uTreble * 0.22);

  vec3 grid = dir * 170.0;
  float starHash = hash(floor(grid));
  float starShape = pow(max(0.0, 1.0 - length(fract(grid) - 0.5) * 2.0), 9.0);
  col += vec3(0.75, 0.88, 1.0) * step(0.996, starHash) * starShape * (0.5 + uTreble * 2.0);

  float radius = uShock * (1.45 + uSub * 0.7);
  float ring = exp(-pow((length(dir.xy) - radius) * 16.0, 2.0)) * max(0.0, 1.0 - uShock / 1.2);
  col += mix(uColorB, uColorC, 0.5) * ring * (0.5 + uBass * 1.2 + uSub * 0.8);

  float bassBloom = exp(-pow(length(dir.xy) * 1.7, 2.0)) * uSub * 0.22;
  col += mix(uColorB, vec3(1.0), 0.25) * bassBloom;

  col *= 1.0 + uBeat * 0.35 + uBass * 0.25 + uSub * 0.28 + uLevel * 0.1;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
