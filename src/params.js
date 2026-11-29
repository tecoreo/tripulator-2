export const MODES = ['mandala', 'fractal', 'kaleido', 'tunnel', 'organic'];

export const RANGES = {
  speed: [0.15, 1.2],
  hue: [0, 1],
  glow: [0.6, 1.8],
  scale: [1.2, 2.2],
  tunnelScale: [0.5, 2],
};

export const DENSITY = {
  mandala: { min: 1, max: 6, def: 4 },
  fractal: { min: 1, max: 12, def: 8 },
  kaleido: { min: 1, max: 8, def: 5 },
  tunnel: { min: 2, max: 24, def: 8 },
  organic: { min: 1, max: 8, def: 5 },
};

function look(mode) {
  const density = DENSITY[mode];
  const scale = mode === 'tunnel' ? 1 : 1.5;
  return { speed: 0.4, hue: 0, density: density.def, glow: 1.2, scale };
}

export function createParams() {
  return {
    mode: 'mandala',
    quality: 'medium',
    looks: Object.fromEntries(MODES.map((mode) => [mode, look(mode)])),
  };
}

function lerp(range, t) {
  return range[0] + (range[1] - range[0]) * t;
}

export function randomizeLook(mode, rand = Math.random) {
  const density = DENSITY[mode];
  const scale = mode === 'tunnel' ? RANGES.tunnelScale : RANGES.scale;
  const span = density.max - density.min + 1;
  return {
    speed: lerp(RANGES.speed, rand()),
    hue: lerp(RANGES.hue, rand()),
    density: density.min + Math.floor(rand() * span),
    glow: lerp(RANGES.glow, rand()),
    scale: lerp(scale, rand()),
  };
}

export function scaleRange(mode) {
  return mode === 'tunnel' ? RANGES.tunnelScale : RANGES.scale;
}
