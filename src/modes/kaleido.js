import { shaderSource } from '../palette.js';

export const FRAG = shaderSource(`
  const float MAX_I = 8.0;
  for (float i = 0.0; i < MAX_I; i++) {
    if (i >= uDensity) break;
    float ang = atan(uv.y, uv.x);
    float seg = 6.28318 / (4.0 + uScale);
    ang = abs(mod(ang, seg) - seg * 0.5);
    uv = vec2(cos(ang), sin(ang)) * length(uv);
    float d = length(uv);
    d = abs(sin(d * 9.0 + uTime * uSpeed) * sin(ang * 6.0 + i + uTime * uSpeed));
    d = 0.02 / (d + 0.02);
    vec3 col = palette(length(uv0) + i * 0.45 + uTime * uSpeed, uHue);
    finalColor += col * d * (0.35 + 0.15 * i) * uGlow;
  }
  finalColor += palette(uHue + uTime * uSpeed * 0.1, uHue) * exp(-length(uv0) * 3.0) * uGlow;
`);
