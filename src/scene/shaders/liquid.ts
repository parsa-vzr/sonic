// Shared 3D simplex noise (Ashima Arts / Stefan Gustavson, MIT).
const noise = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

export const liquidVertex = /* glsl */ `
uniform float uTime;
uniform float uBass;
uniform float uSub;
uniform float uMid;
uniform float uTreble;
uniform float uLevel;
uniform float uBeat;

varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying float vDisplacement;

${noise}

// Single displacement function reused for the centre and two tangent samples
// so the normal stays perfectly smooth under deformation.
float displace(vec3 dir, float t) {
  float n1 = snoise(dir * 1.35 + vec3(0.0, t * 0.42, 0.0));
  float n2 = snoise(dir * 2.60 + vec3(t * 0.31, 0.0, -t * 0.24));
  float n3 = snoise(dir * 4.80 + vec3(-t * 0.62, t * 0.28, t * 0.19));
  float ripple = sin(dir.y * 5.0 - t * 1.25 + n1 * 2.4);

  float a1 = 0.075 + uBass * 0.145 + uBeat * 0.05;
  float a2 = 0.022 + uMid * 0.07;
  float a3 = 0.004 + uTreble * 0.015;
  float breath = sin(dir.y * 3.4 - t * 1.7 + n1 * 1.4);
  return n1 * a1 + n2 * a2 + n3 * a3
       + ripple * (0.005 + uBeat * 0.02)
       + breath * (0.015 + uSub * 0.15 + uBass * 0.03)
       + uLevel * 0.035;
}

void main() {
  vec3 dir = normalize(position);
  float disp = displace(dir, uTime);
  vec3 point = dir * (1.0 + disp);

  vec3 ref = abs(dir.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 tangent = normalize(cross(ref, dir));
  vec3 bitangent = cross(dir, tangent);
  float eps = 0.02;
  vec3 dT = normalize(dir + tangent * eps);
  vec3 dB = normalize(dir + bitangent * eps);
  vec3 pointT = dT * (1.0 + displace(dT, uTime));
  vec3 pointB = dB * (1.0 + displace(dB, uTime));
  vec3 normalLocal = normalize(cross(pointT - point, pointB - point));
  if (dot(normalLocal, dir) < 0.0) normalLocal = -normalLocal;

  float angle = uTime * 0.045;
  float c = cos(angle);
  float s = sin(angle);
  mat3 spin = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
  point = spin * point;
  normalLocal = spin * normalLocal;

  vec4 world = modelMatrix * vec4(point, 1.0);
  vWorldPos = world.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normalLocal);
  vDisplacement = disp;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const liquidFragment = /* glsl */ `
uniform float uTime;
uniform float uBass;
uniform float uSub;
uniform float uTreble;
uniform float uLevel;
uniform float uBeat;
uniform float uPointer;

varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying float vDisplacement;

// Procedural studio environment: deep indigo base, cyan sky, magenta strips.
vec3 environment(vec3 dir) {
  float y = dir.y;
  vec3 col = vec3(0.012, 0.010, 0.035);
  col = mix(col, vec3(0.24, 0.07, 0.55), smoothstep(-0.85, 0.15, y));
  col = mix(col, vec3(0.05, 0.28, 0.82), smoothstep(-0.15, 0.62, y));
  col = mix(col, vec3(0.16, 0.86, 0.98), smoothstep(0.48, 0.98, y) * 0.82);

  // Two broad studio softboxes keep the reflection liquid, not striped.
  float softboxA = pow(max(dot(dir, normalize(vec3(-0.35, 0.70, 0.55))), 0.0), 3.0);
  float softboxB = pow(max(dot(dir, normalize(vec3(0.72, 0.10, 0.62))), 0.0), 4.0);
  col += vec3(0.42, 0.58, 1.00) * softboxA * 0.55;
  col += vec3(0.92, 0.26, 0.82) * softboxB * 0.38;
  return col;
}

// Iridescent cosine palette for thin-film interference.
vec3 iridescence(float t) {
  return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndv, 2.6);

  vec3 R = reflect(-V, N);
  R.y += uPointer * 0.06;
  vec3 col = environment(R);

  float phase = ndv * 1.35 + vDisplacement * 0.35 + uTime * 0.03
              + uPointer * 0.10 + uBass * 0.14;
  vec3 film = iridescence(phase);
  col = mix(col, col * film * 1.55, 0.3 + fresnel * 0.26);

  vec3 key  = normalize(vec3(-0.55, 0.78, 0.62));
  vec3 rim  = normalize(vec3(0.88, -0.12, 0.42));
  vec3 back = normalize(vec3(0.05, 0.40, -0.92));
  col += vec3(0.68, 0.82, 1.00) * pow(max(dot(reflect(-key, N), V), 0.0), 38.0) * 1.4;
  col += vec3(0.96, 0.38, 0.92) * pow(max(dot(reflect(-rim, N), V), 0.0), 24.0) * 0.95;
  col += vec3(0.26, 0.92, 1.00) * pow(max(dot(reflect(-back, N), V), 0.0), 30.0) * 0.75;

  float wrap = pow(clamp(dot(N, key) * 0.5 + 0.5, 0.0, 1.0), 3.0);
  col += vec3(0.22, 0.08, 0.48) * wrap * 0.5;

  vec3 rimColor = mix(vec3(0.36, 0.12, 0.92), vec3(0.08, 0.92, 1.0), smoothstep(0.15, 1.0, fresnel));
  col += rimColor * fresnel * (0.58 + uBeat * 1.15 + uLevel * 0.4);
  col += film * uTreble * 0.075;
  col += film * uBeat * 0.22 + film * uSub * 0.08;
  col += vec3(0.34, 0.14, 0.82) * uBeat * 0.14;
  col += vec3(0.75, 0.88, 1.0) * uBeat * 0.09;
  col += vec3(0.45, 0.20, 0.90) * uSub * 0.05;
  col *= mix(0.68, 1.0, smoothstep(-0.28, 0.28, vDisplacement));
  col *= 1.0 + uSub * 0.1;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const glowVertex = /* glsl */ `
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const glowFragment = /* glsl */ `
uniform float uBeat;
uniform float uLevel;
uniform float uPointer;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float fresnel = pow(1.0 - abs(dot(N, V)), 2.0);
  vec3 tint = mix(vec3(0.30, 0.08, 0.85), vec3(0.05, 0.72, 1.0), fresnel + uPointer * 0.1);
  float intensity = 0.3 + uBeat * 0.55 + uLevel * 0.25;
  gl_FragColor = vec4(tint * intensity, fresnel * 0.4);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
