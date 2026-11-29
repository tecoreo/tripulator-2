export const PALETTE_GLSL = `
vec3 palette(float t, float hue) {
  vec3 a = vec3(0.5);
  vec3 b = vec3(0.5);
  vec3 c = vec3(1.0);
  vec3 d = vec3(0.0, 0.33, 0.67) + hue;
  return a + b * cos(6.28318 * (c * t + d));
}
`;

export function shaderSource(body) {
  return `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform float uSpeed;
uniform float uHue;
uniform float uDensity;
uniform float uGlow;
uniform float uScale;
out vec4 fragColor;
${PALETTE_GLSL}
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uResolution) / uResolution.y;
  vec2 uv0 = uv;
  vec3 finalColor = vec3(0.0);
${body}
  finalColor = finalColor / (finalColor + vec3(1.0));
  fragColor = vec4(finalColor, 1.0);
}
`;
}
