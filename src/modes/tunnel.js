import { shaderSource } from '../palette.js';

export const FRAG = shaderSource(`
  vec2 p = uv * uScale;
  float r = length(p);
  float z = 1.0 / (r + 0.001);
  float rings = abs(fract(z * uDensity + uTime * uSpeed) - 0.5);
  float spokes = abs(fract(atan(p.y, p.x) * 1.909859 + z * 0.15 + uTime * uSpeed * 0.25) - 0.5);
  float d = min(rings, spokes * 1.4);
  d = 0.02 / (d + 0.015);
  vec3 col = palette(z * 0.04 + uTime * uSpeed * 0.2, uHue);
  finalColor += col * d * uGlow;
`);
