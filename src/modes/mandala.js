import { shaderSource } from '../palette.js';

export const FRAG = shaderSource(`
  const float MAX_I = 6.0;
  for (float i = 0.0; i < MAX_I; i++) {
    if (i >= uDensity) break;
    uv = fract(uv * uScale) - 0.5;
    float d = length(uv);
    d = sin(d * 8.0 + uTime * uSpeed) / 8.0;
    d = abs(d) + 0.004;
    d = 0.02 / d;
    vec3 col = palette(length(uv0) + i * 0.4 + uTime * uSpeed, uHue);
    finalColor += col * d * uGlow;
  }
`);
