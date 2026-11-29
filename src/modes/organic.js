import { shaderSource } from '../palette.js';

export const FRAG = shaderSource(`
  const float MAX_I = 8.0;
  for (float i = 0.0; i < MAX_I; i++) {
    if (i >= uDensity) break;
    uv = fract(uv * uScale) - 0.5;
    float d = length(uv) * exp(-length(uv0));
    d = sin(d * 8.0 + uTime * uSpeed + i * 0.65) / 8.0;
    d = abs(d) + 0.01;
    d = pow(0.02 / d, 1.15);
    vec3 col = palette(length(uv0) + i * 0.4 + uTime * uSpeed * 0.35 + uHue, uHue + i * 0.08);
    finalColor += col * d * uGlow;
  }
`);
