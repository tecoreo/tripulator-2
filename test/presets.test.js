import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODES, RANGES, DENSITY, randomizeLook } from '../src/params.js';
import { FRAG as mandala } from '../src/modes/mandala.js';
import { FRAG as fractal } from '../src/modes/fractal.js';
import { FRAG as kaleido } from '../src/modes/kaleido.js';
import { FRAG as tunnel } from '../src/modes/tunnel.js';
import { FRAG as organic } from '../src/modes/organic.js';
import { PALETTE_GLSL } from '../src/palette.js';
import {
  PRESET_KEY,
  emptyStore,
  parseStore,
  saveInto,
  serialize,
} from '../src/presets.js';

test('preset round-trip keeps per-mode arrays and only the five look fields', () => {
  assert.equal(PRESET_KEY, 'tripulator-2-presets');
  const store = saveInto(emptyStore(), 'fractal', {
    name: 'ridge',
    speed: 0.4,
    hue: 0.2,
    density: 8,
    glow: 1.1,
    scale: 1.6,
    quality: 'high',
  });
  const back = parseStore(serialize(store));
  assert.deepEqual(Object.keys(back).sort(), [...MODES].sort());
  assert.equal(back.mandala.length, 0);
  assert.equal(back.fractal.length, 1);
  assert.deepEqual(Object.keys(back.fractal[0]).sort(), ['density', 'glow', 'hue', 'name', 'scale', 'speed']);
  assert.equal(back.fractal[0].quality, undefined);
  assert.equal(back.fractal[0].name, 'ridge');
  assert.equal(back.fractal[0].density, 8);
});

test('randomize stays inside the locked ranges', () => {
  for (const mode of MODES) {
    const look = randomizeLook(mode, () => 0);
    const scale = mode === 'tunnel' ? RANGES.tunnelScale : RANGES.scale;
    assert.equal(look.speed, RANGES.speed[0]);
    assert.equal(look.hue, RANGES.hue[0]);
    assert.equal(look.glow, RANGES.glow[0]);
    assert.equal(look.scale, scale[0]);
    assert.equal(look.density, DENSITY[mode].min);
    const high = randomizeLook(mode, () => 0.999);
    assert.ok(high.density <= DENSITY[mode].max);
    assert.ok(high.speed <= RANGES.speed[1]);
  }
});

test('shader sources use the shared palette and the locked technique caps', () => {
  assert.match(PALETTE_GLSL, /a \+ b \* cos\(6\.28318 \* \(c \* t \+ d\)\)/);
  for (const source of [mandala, fractal, kaleido, tunnel, organic]) {
    assert.match(source, /palette\(float t, float hue\)/);
    assert.equal(source.includes('mtyGWy'), false);
  }
  assert.match(mandala, /const float MAX_I = 6\.0/);
  assert.match(mandala, /fract\(uv \* uScale\) - 0\.5/);
  assert.match(mandala, /0\.02 \/ d/);
  assert.match(mandala, /col \* d \* uGlow/);
  assert.match(fractal, /const float MAX_I = 12\.0/);
  assert.match(fractal, /uv = abs\(uv\)/);
  assert.match(fractal, /uv\.xy = uv\.yx/);
  assert.match(fractal, /pow\(0\.01 \/ d, uGlow\)/);
  assert.match(kaleido, /const float MAX_I = 8\.0/);
  assert.match(kaleido, /atan\(uv\.y, uv\.x\)/);
  assert.match(kaleido, /sin\(d \* 9\.0 \+ uTime \* uSpeed\) \* sin\(ang \* 6\.0/);
  assert.match(kaleido, /exp\(-length\(uv0\) \* 3\.0\) \* uGlow/);
  assert.match(tunnel, /1\.0 \/ \(r \+ 0\.001\)/);
  assert.match(organic, /const float MAX_I = 8\.0/);
  assert.match(organic, /exp\(-length\(uv0\)\)/);
  assert.equal(DENSITY.mandala.def, 4);
  assert.equal(DENSITY.fractal.def, 8);
  assert.equal(DENSITY.kaleido.def, 5);
  assert.equal(DENSITY.tunnel.def, 8);
  assert.equal(DENSITY.organic.def, 5);
});
