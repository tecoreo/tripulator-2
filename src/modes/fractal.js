import { shaderSource } from '../palette.js';

export const FRAG = shaderSource(`
  const float MAX_I = 12.0;
  for (float i = 0.0; i < MAX_I; i++) {
    if (i >= uDensity) break;
    uv = fract(uv * uScale) - 0.5;
    uv = abs(uv);
    if (uv.x < uv.y) uv.xy = uv.yx;
    float d = length(uv);
    d = sin(d * 10.0 + uTime * uSpeed + i) / 8.0;
    d = abs(d) + 0.008;
    d = pow(0.01 / d, uGlow);
    vec3 col = palette(length(uv0) + i * 0.35 + uTime * uSpeed * 0.5, uHue);
    finalColor += col * d;
  }
`);
