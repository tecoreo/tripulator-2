# Tripulator-2 Sprint-1 — implementation design

| | |
| --- | --- |
| Author | _placeholder_ |
| Date | 2026-11-29 |
| Status | Draft |
| Repo | `D:\code\tripulator-2` |
| Branch / stack base | local `Sprint-1` (no `origin`) |
| Binding inputs | `docs/sprint-plan.md`, `docs/concept-brief.md`, `docs/Sprint-1-goal-prompt.md` |
| Non-binding | the current tree, where it disagrees with the plan. File names below match the tree. Behavior follows the plan. |

This document is the spec `/execute-plan` implements. It does not add Three.js, audio, bloom, a timeline, a shader editor, FFmpeg, a second muxer, flight, mobile, preset files, or pasted Shadertoy source.

## Overview

Tripulator-2 is a local 1920×1080 fragment-shader laboratory. One WebGL2 canvas, one fullscreen triangle, five single-pass modes, a lil-gui panel, and an MP4 take at 35, 55, or 90 Mbps. The picture family is domain fold, inverse or power glow, a cosine palette, and (for the tunnel) polar rings. Recording must not hitch, and it must not silently fall back to canvas-record’s ~26 Mbps estimate.

The Sprint-1 tree already contains that lab (mandala, fractal, kaleido, tunnel, organic, lil-gui, canvas-record 6.0.1). This design keeps those file names and the shader bodies that already satisfy the locked techniques. It does not treat accidental deviations as requirements. Where the tree and the plan disagree, the sections below say which one wins. An unverified local observation (High profile, level_idc 42, about 18.3 Mbps after a 90 Mbps / `avc1.640034` request) stays an Open Question. Nothing in the repo records that ffprobe line. The probe order does not change to paper over it.

## Context and locked scope

Workspace is `D:\code\tripulator-2`. Do not implement this in `D:\code\tripulator`. Do not import Three.js. Do not copy the old 3D modes.

Locked product, from the sprint plan (engineering) and the concept brief (the picture):

- Static local lab. No backend, accounts, or cloud render.
- Vite, `base: './'`, static `dist/`. `start_this_baby.bat` serves `dist/` with `py -3 -m http.server` on port 8080. It does not run Vite.
- Node stays on the machine’s current 22.x. Do not upgrade Node. `.npmrc` sets `engine-strict=false` because canvas-record 6.0.1 declares `node: ">=26.0.0"`.
- Pin `canvas-record@6.0.1` exactly. lil-gui. One WebGL2 canvas. Drawing buffer 1920×1080, pixel ratio 1, CSS-scaled, `antialias: true`, `preserveDrawingBuffer: true`.
- Five fragment shaders. One shared cosine palette string concatenated into each. No mode class. No shader preprocessor. No second pass.
- Uniforms per mode: speed, hue, density, glow, scale. Randomize and presets touch only the current mode.
- **M** toggles the menu. **1–5** select modes. **S** saves. **R** randomizes the current mode only. **R** does not record. Record is a lil-gui button.
- Quality is global: Low `35_000_000`, Medium `55_000_000`, High `90_000_000`. It is not stored in presets.
- Recording: dynamic import on the first Record press. `WebCodecsEncoder` if `VideoEncoder` exists, else `H264MP4Encoder`. Never `FFmpegEncoder`. `start({ initOnly: true })`. Render, then `await step()`, then advance time by 1/60. `latencyMode: "quality"`. `bitrateMode: "variable"`. Codec `avc1.640034`, then `avc1.640033` only if the probe fails. `prefer-hardware`, then `no-preference`. Stream to the save dialog when `showSaveFilePicker` exists; otherwise in-memory download. A save-dialog `AbortError` returns to the live clock and does not start the in-memory take. Any other throw, and a file-system `start` that resolves with no writable stream, fall back once to in-browser download only if `recordCancel` is still false. An unstarted recorder is released with `muxer.cancel`, never `recorder.stop()` (`Output.finalize` throws before the first `step`). Stop during start sets a cancel flag and does not enter the record loop. `recording` becomes true only when that loop is about to run.
- Presets: `localStorage` key `tripulator-2-presets`. Per-mode arrays of `{ name, speed, hue, density, glow, scale }` only.
- Start sequence is DOM/CSS, under four seconds. Listeners are already attached. No idle fullscreen.
- Tests import the shipped helpers and read the real shader, record, and menu source. `npm test` and `npm run build` exit 0.
- There is no git `origin`. Stack base is local `Sprint-1`. `/execute-plan --no-graphite`. Do not run `git fetch origin main`, `git checkout main`, `git reset --hard origin/main`, or `git push --force-with-lease origin`. A push failure is expected and must not fail a PR or cascade-skip the rest. Merge the stack tip back onto `Sprint-1`. Do not push. Do not create `.sprint/remote.json`. Do not commit large videos.

## Background and motivation

Tripulator-1 is a 3D fly-through. The picture wanted now is a full-screen neon instrument that is dense at the default slider values, readable in the menu, saveable per mode, and recordable at 1920×1080 without a compression stutter. The useful outcome is five pictures that are obviously different, a preset that round-trips, and a High take whose configured bitrate is the table value rather than the library estimate.

The current pain is not “we need a scene graph.” It is that a fullscreen shader recorder has several silent failure modes: a 26 Mbps estimate applied before user options, a hardware-acceleration hint Chrome treats as mandatory, an uncapped iteration loop at 1080p, one slider set smeared across modes, and an in-memory MP4 that holds a second copy for fast-start. Those are already decided. This document pins the code shape so a later PR cannot reintroduce them.

## Goals and non-goals

### Goals

- `npm run build` writes `dist/index.html` with relative asset URLs (`base: './'`).
- `start_this_baby.bat` serves that `dist/` on `127.0.0.1:8080` and does not invoke Vite.
- Five modes, one program swap, the locked fold / glow / density caps.
- Menu contrast, keys, presets, and randomize as specified.
- A record path whose `encoderOptions.bitrate` is 35, 55, or 90 Mbps, with the probe order above.
- Node tests for the bitrate table, the preset shape, and render-then-step order, plus source reads of the shader, record, and menu modules.
- The stack tip merged back onto local `Sprint-1`.

### Non-goals

- Three.js, meshes, flight, OrbitControls, a scene graph, or any second drawing buffer.
- Bloom, audio, a timeline, a shader text editor, mobile layout, touch controls.
- FFmpeg, `@ffmpeg/ffmpeg`, `@ffmpeg/core`, `FFmpegEncoder`, or a second muxer.
- Pasting Shadertoy `mtyGWy`. Techniques only. The five bodies below are the pictures.
- Preset files, preset sharing, accounts, a backend.
- Upgrading Node. A feature flag service. Pushing. `.sprint/remote.json`.
- Idle fullscreen, auto-hiding the menu, or drawing menu text into the fragment shader.
- Changing the codec ladder because a hardware encoder ignored a correct config.

## File map and who owns state

```
index.html
start_this_baby.bat
vite.config.js
package.json
package-lock.json
.npmrc
src/main.js          clocks, keys, mode map, record session
src/params.js        live uniforms and global quality
src/presets.js       localStorage document
src/menu.js          lil-gui only
src/record.js        bitrate table, probe, loop helper, recorder factory
src/gl.js            one WebGL2 context, one triangle, program cache
src/palette.js       the only shared GLSL: palette string + wrapper
src/modes/mandala.js
src/modes/fractal.js
src/modes/kaleido.js
src/modes/tunnel.js
src/modes/organic.js
test/bitrate.test.js
test/presets.test.js
test/record-loop.test.js
```

`src/palette.js` is the module the goal prompt allows (“the palette string may live in one module and be concatenated”). It is not a mode base class. No other file exports GLSL. Modes do not import each other.

| State | Owner | Written by | Read by |
| --- | --- | --- | --- |
| `mode`, five `looks`, global `quality` | `params.js` `createParams()` | menu sliders, `randomizeLook`, preset load, quality dropdown | `gl.draw`, `record` bitrate lookup |
| Preset document | `presets.js` | `saveInto` / `deleteNamed` / `writeStore` | `readStore` / `parseStore`, menu names |
| Compiled programs | `gl.js` session `programs` Map | `programFor`, keyed only by mode id | `draw` |
| GUI widgets | `menu.js` | lil-gui, rebound on mode change | not the encoder |
| `simTime`, `recording`, `recordBusy`, rAF id | `main.js` | live clock and record clock | `paint` |
| Encoder instance | local to `toggleRecord` | first Record press | `step` / `stop` |

`params.js` does not touch `localStorage`. `presets.js` does not own the live look objects. Loading a preset copies the five numbers onto `params.looks[mode]` and then rebinds the sliders. Quality never enters `presets.js`.

There is no mode class, no `Mode` prototype, and no `switch (mode)` inside a shader. `main.js` holds a plain object:

```js
const FRAGMENTS = {
  mandala: mandalaFrag,
  fractal: fractalFrag,
  kaleido: kaleidoFrag,
  tunnel: tunnelFrag,
  organic: organicFrag,
};
```

Normative defaults (`createParams` in `src/params.js`):

| Field | Value |
| --- | --- |
| `mode` | `'mandala'` |
| `quality` | `'medium'` (55 Mbps). Not a look field. |
| `speed` | `0.4` for every mode |
| `hue` | `0` |
| `glow` | `1.2` |
| `scale` | `1.5`, except tunnel `1` |
| density | mandala 4, fractal 8, kaleido 5, tunnel 8, organic 5 |

Slider ranges are the plan’s ranges. Folded density floors at 1 so a slider cannot select a zero-iteration black frame. Tunnel density is ring frequency, range 2–24, not a fold count.

```js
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
```

`randomizeLook(mode, rand = Math.random)` rewrites only that mode’s five fields, inside those ranges. Density is an integer:

```js
density: density.min + Math.floor(rand() * (density.max - density.min + 1))
```

`Math.random()` never returns 1, so the value cannot exceed `max`. A `rand` of `0` returns every minimum. Do not use `Math.round` (it can land past `max`). Randomize does not change `quality` and does not touch the other four looks.

The plan’s phrase “integer uniform” is satisfied by this integer CPU value plus a `break` on the uniform. The GLSL declaration stays `uniform float uDensity`, set with `gl.uniform1f` of that integer. That is what `src/palette.js` and `src/gl.js` compile today. Do not also introduce `uniform int` (tunnel would need a `float()` cast and a second spelling of every body). Do not stringify the density into the shader. The program cache key is the mode id only, so a density edit does not recompile.

## Live clock versus record clock

Two clocks. They are not mixed.

```mermaid
stateDiagram-v2
  [*] --> Live
  Live --> Starting: Record pressed, recordBusy true, recording still false, cancel rAF
  Starting --> Live: recordCancel or AbortError, no loop
  Starting --> Recording: about to runRecordLoop, recording becomes true
  Recording --> Live: stop finished, one new rAF
  state Live {
    [*] --> Frame
    Frame --> Frame: rAF, dt clamped to 50ms, simTime += dt
  }
  state Recording {
    [*] --> Shot
    Shot --> Shot: render(clock), await step, clock += 1/60
  }
```

`recording` is false for the whole Starting state, including probe, import, and the save dialog. It becomes true only in the transition into the record loop. Stop during Starting sets `recordCancel`. It does not pretend the loop is already running.

Live clock, `main.js` `live(now)`:

- Driven only by `requestAnimationFrame`.
- `dt = min(0.05, (now - last) / 1000)`. First frame uses `last = now`, so `dt` is 0. The clamp is 50 ms.
- `simTime += dt`. `paint(simTime)` draws the current mode.
- While `recordBusy || recording`, `live` returns immediately and does not schedule another frame. That covers Starting (`recordBusy` is true, `recording` is still false) and the loop. The start path also `cancelAnimationFrame`s the pending id, so a callback already queued cannot paint during the picker.
- After the take, exactly one `requestAnimationFrame(live)` is scheduled from the record `finally` block. Do not schedule from both the callback and `finally`.

Record clock:

- Starts at the current `simTime` (the picture must not jump back to 0 when Record is pressed).
- Advances by `1/60` only after `await recorder.step()` returns.
- The frame that was just encoded used the clock value from before that add.
- When the loop finishes, `simTime` becomes that clock so the live picture continues from the last encoded frame.
- No `requestAnimationFrame` anywhere in `runRecordLoop` or in `src/record.js`. The helper’s source text must not contain the identifier `requestAnimationFrame`, including comments. The test asserts that.

`runRecordLoop` is the only record loop. Its only await is `await step()`.

```js
export const FRAME_RATE = 60;

export async function runRecordLoop({ isRecording, render, step, advance }) {
  while (isRecording()) {
    render();
    await step();
    advance(1 / FRAME_RATE);
  }
}
```

Forbidden in that loop: encoding a frame and then drawing, `latencyMode: "realtime"`, awaiting anything between `render()` and `step()` (no `await getFrame` in the app, no `await nextFrame`, no timer), and scheduling the next iteration with rAF. `step()` is allowed to await internally. That is the library. The app does not insert another await in front of it.

The live callback must not keep drawing while the record loop is also drawing. Both write the same canvas. One clock owns the canvas at a time.

## How a mode shader is built and swapped

One WebGL2 context. One program per mode. Swap is `useProgram`. There is no scene graph to hang a mode on.

Context, created once in `createContext` (`src/gl.js`):

```js
canvas.width = 1920;
canvas.height = 1080;
const gl = canvas.getContext('webgl2', {
  alpha: false,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
```

`antialias` and `preserveDrawingBuffer` are required. `preserveDrawingBuffer` is what makes the later `VideoFrame` read the buffer that `drawArrays` just wrote. `alpha: false` keeps the page composite from premultiplying against the black HTML background. `powerPreference` is the shell’s concrete hint; it is not a second context.

Do not read `devicePixelRatio`. Do not set `canvas.width` to `1920 * dpr`. A 2× display still has a 1920×1080 drawing buffer. CSS is `canvas { width: 100%; height: 100%; display: block; }`, which stretches the buffer to the window. That stretch is display-only. The file is the buffer, unsqueezed 16:9. Do not resize the buffer to `clientWidth` to “fix” the stretch, and do not add a letterbox.

The vertex shader is a clip-space pass-through. The triangle is `Float32Array([-1, -1, 3, -1, -1, 3])`, `drawArrays(TRIANGLES, 0, 3)`. One draw. No index buffer, no second geometry, no quad made of two triangles.

`programFor(session, key, fragment)` compiles and links on first use and stores `{ program, locations }` in a `Map` keyed by the mode id. Uniform locations are `uResolution`, `uTime`, `uSpeed`, `uHue`, `uDensity`, `uGlow`, `uScale`. `draw` always sets the viewport and `uResolution` to `(1920, 1080)`, not to the CSS size.

Compile failure throws `Error` with `getShaderInfoLog`. Link failure throws with `getProgramInfoLog`. Do not keep a silent black program.

Until PR 2 there is no fragment program. PR 1 clears black (`clearColor(0,0,0,1)`, `clear(COLOR_BUFFER_BIT)`). From PR 2 onward the canvas is the current mode’s shader, not a clear.

### Palette and wrapper

`src/palette.js` exports `PALETTE_GLSL` and `shaderSource(body)`. Concatenation is a JavaScript template literal. It does not parse GLSL, does not honor `#if`, and does not take a mode id. That is why it is not a preprocessor. Do not grow it into one.

```js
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
```

UV is `(fragCoord * 2 - resolution) / resolution.y`, as the plan requires. The palette is `a + b * cos(6.28318 * (c * t + d))` with `a = b = 0.5`, `c = 1`, and `d = vec3(0.0, 0.33, 0.67) + hue`. Reinhard `finalColor / (finalColor + 1)` is the last line of the wrapper, once, after the mode body. Modes do not repeat it and do not include `#version`.

Folded-mode loop shape, inside the body. `MAX_I` is a compile-time constant. The uniform is not the loop bound.

```glsl
const float MAX_I = <cap>;
for (float i = 0.0; i < MAX_I; i++) {
  if (i >= uDensity) break;
  // fold, then glow
}
```

A `float` index compared with an integer-valued `uDensity` is exact at these caps (max 12). Do not write `for (i < uDensity)` with a non-constant bound. Do not rebuild the shader when the slider moves.

```mermaid
flowchart LR
  body["mode body string"] --> wrap["shaderSource concatenates palette + wrapper"]
  wrap --> cache["programFor key = mode id"]
  look["params.looks mode"] --> draw["draw uniforms"]
  cache --> draw
  draw --> canvas["one WebGL2 canvas"]
```

## Each mode

Normative bodies are the Sprint-1 sources. They already contain the locked technique lines. Do not replace a body with a different formula that merely includes the same substring. Do not import `three`. Do not mention `mtyGWy`. No bloom pass, no audio uniform, no second output.

### Mandala (`src/modes/mandala.js`, key `1`)

Fold: `fract(uv * uScale) - 0.5` inside the loop. Glow: `d = 0.02 / d`, then the contribution is `col * d * uGlow`. The inverse term itself stays `0.02 / d`. `uGlow` scales the contribution; it is not an exponent. Palette is radial: `palette(length(uv0) + i * 0.4 + uTime * uSpeed, uHue)`. Cap `MAX_I = 6`, default density 4.

Does not: power glow, angular fold, a tunnel `z`, an exponential falloff, a loop past 6, or a recompile when density changes.

```js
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
```

### Fractal (`src/modes/fractal.js`, key `2`)

Fold: the same `fract(uv * uScale) - 0.5`, then `uv = abs(uv)`, then an axis swap `if (uv.x < uv.y) uv.xy = uv.yx`. Glow: `pow(0.01 / d, uGlow)`. That exponent is the glow. Do not also multiply the contribution by `uGlow` (that would apply glow twice and is not the shipped body). Cap `MAX_I = 12`, default density 8.

Does not: mandala’s `0.02 / d` as the glow, kaleido’s angular fold, a loop past 12, or dropping the default below 8 unless a frame-time measurement on the target GPU says the default itself misses frames. The cap stays 12. Lower the default, not the resolution. See Risks.

```js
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
```

### Kaleidoscope (`src/modes/kaleido.js`, key `3`)

Fold: angular. `atan(uv.y, uv.x)`, segment `6.28318 / (4.0 + uScale)`, fold into the segment, reconstruct with `cos`/`sin` times `length(uv)`. Layered sine: `sin(d * 9.0 + uTime * uSpeed) * sin(ang * 6.0 + i + uTime * uSpeed)`. Bright core: a second contribution, `exp(-length(uv0) * 3.0)`, outside the loop. Both contributions are multiplied by `uGlow`. Cap `MAX_I = 8`, default density 5.

Does not: abs/axis-swap as its fold, tunnel rings, a loop past 8, or a core term that skips `uGlow`.

```js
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
```

### Tunnel (`src/modes/tunnel.js`, key `4`)

No fold loop and no `MAX_I`. `p = uv * uScale`, `r = length(p)`, `z = 1.0 / (r + 0.001)`. Rings are `fract(z * uDensity + uTime * uSpeed)`. Density is that ring frequency, range 2–24, default 8. Spoke count is the constant `1.909859` on `atan`, not the density slider. The contribution is multiplied by `uGlow`. Scale slider is 0.5–2, default 1.

Does not: a capped iteration loop, treating density as a fold count, kaleido’s angular symmetry, or scale range 1.2–2.2.

```js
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
```

### Organic (`src/modes/organic.js`, key `5`)

Fold: `fract(uv * uScale) - 0.5` inside the loop. Falloff: `exp(-length(uv0))` on the pre-fold UV, multiplied into `d`. The contribution is multiplied by `uGlow`. Palette phase drifts: the `palette` `t` argument includes `uTime * uSpeed * 0.35`. Cap `MAX_I = 8`, default density 5.

The shipped body also shapes `d` with `pow(0.02 / d, 1.15)` at a fixed exponent. That exponent is not `uGlow`. Keep it. `uGlow` remains the multiplier on the contribution, which is the locked organic glow.

Does not: fractal’s `pow(0.01 / d, uGlow)`, a loop past 8, tunnel `z`, or a falloff computed from the folded `uv` instead of `uv0`.

```js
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
```

## Menu, keys, and the start sequence

### Menu

lil-gui `0.21.0`, title `Laboratory`. Construct with a container so `autoPlace` stays off (`GUI` sets `autoPlace` false when `container` is set):

```js
const gui = new GUI({ container: stage, title: 'Laboratory' });
```

`stage` is `#menu`. CSS, on the container, not on `.lil-gui`:

```css
#menu {
  position: fixed;
  top: 0;
  right: 12px;
  z-index: 5;
  max-height: 100%;
  overflow: auto;
}
.lil-gui {
  --width: 380px;
  --background-color: #140818ee;
  --text-color: #f7f2ff;
  --title-text-color: #f7f2ff;
  --title-background-color: #2c1238;
  --widget-color: #241428;
  --hover-color: #3a1848;
  --focus-color: #ff4fd8;
  --number-color: #7dffe8;
  --string-color: #f7f2ff;
}
.lil-gui .lil-controller.lil-disabled {
  opacity: 1;
}
```

`--title-text-color` is set explicitly because lil-gui paints the root title with that variable (`lil-gui.css`: `.lil-gui.lil-root > .lil-title { color: var(--title-text-color) }`), not with `--text-color`.

Contrast rules, from lil-gui’s own stylesheet:

- Buttons use `background: var(--widget-color)` and `color: var(--text-color)`.
- Number inputs use `color: var(--number-color)` on a widget-colored slider.
- String inputs use `color: var(--string-color)` and the shared input `background: var(--widget-color)`.

`--widget-color` `#241428` is not `--text-color` `#f7f2ff`. Number and string colors are light on that dark fill. Do not set `--widget-color` equal to `--text-color` (the button label disappears). Do not set `position: fixed`, `overflow`, or `white-space: normal` on `.lil-gui` itself. That combination made controller hit targets overlap. Scrolling belongs to `#menu`.

Width requirement: the disabled Recording string’s `scrollWidth` is less than or equal to its `clientWidth`. On this machine a 380px root meets that at 202px/202px. 380px is the known satisfying width, not a substitute for the inequality. Do not “fix” overflow by wrapping the string (`white-space: normal`); keep the panel wide enough that the single line fits. The check is on that string input.

The required controller is a disabled string named `Recording` whose value is exactly `Long High takes want the save dialog.` `.disable()` stays so the input is not editable. lil-gui 0.21 still sets `pointer-events: none` on `.lil-controller.lil-disabled` and its descendants. That is what blocks edits. The library also sets `.lil-controller.lil-disabled { opacity: 0.5 }` on the whole row, and `input:disabled { opacity: 1 }` does not undo the parent. Half of `#f7f2ff` over `#241428` is not the contrast specified above. Override that row to `opacity: 1` (the rule in the block above) so the warning is painted at `--string-color` on `--widget-color`. Do not leave the 0.5 dim in place. Do not drop `.disable()`.

```js
const recordingNote = { message: 'Long High takes want the save dialog.' };
gui.add(recordingNote, 'message').name('Recording').disable();
```

Other controls, in an order a reviewer can find:

- Folder `Mode`: one button per mode, labeled `1 mandala` through `5 organic`, calling `actions.jump`.
- `Quality`: lil-gui options `{ Low: 'low', Medium: 'medium', High: 'high' }` bound to `params.quality`. Default `medium`. This is global. It is not inside a look object.
- Folder `Look`: Speed, Hue, Density, Glow, Scale, rebound by destroying and recreating controllers on `params.looks[params.mode]` (the live object, not a copy). Steps: speed/hue/glow/scale `0.01`, density `1`. Density and scale limits come from `DENSITY` and `scaleRange`.
- Record button, name `Record`, switches to `Stop` while a take is running. It calls `actions.toggleRecord`. It is a DOM button. PR 5 may leave it disabled until PR 6.
- `Randomize`, `Save`, `Load`, `Delete`.
- Folder `Presets`: a dropdown of the current mode’s names. Load and Delete use the selected name. Empty list means no dropdown.

**M** is the only visibility toggle (`gui.show()` / `gui.hide()`). The panel starts visible. The intro does not hide it. Nothing auto-hides it. No idle fullscreen.

### Keys

`window` `keydown`, capture phase (`true`). Ignore `event.repeat`. Ignore the event when `event.target` is an `HTMLInputElement` or `HTMLTextAreaElement` (lil-gui number and string fields). Do not ignore a bare `select` beyond what the plan says; the plan names input and textarea only.

| Code | Action |
| --- | --- |
| `KeyM` | Toggle the menu. |
| `Digit1` … `Digit5` | Jump mandala, fractal, kaleido, tunnel, organic. Rebind Look and the preset dropdown. |
| `KeyS` | Save a preset of the current mode. |
| `KeyR` | `randomizeLook` of the current mode only. |

**R** is not wired to `toggleRecord`. The record-loop and bitrate tests read `src/main.js` and fail if the `KeyR` handler calls the recorder. There is no record hotkey.

Until PR 5, PR 3 may use a temporary `Digit2` / `Digit3` listener or a one-line dev switch to show fractal and kaleido. PR 5 deletes that path and owns the table above. The temporary switch must not be a second GUI library.

### Presets

`src/presets.js`. Key `tripulator-2-presets`. Shape:

```js
{
  mandala: [],
  fractal: [],
  kaleido: [],
  tunnel: [],
  organic: [],
}
```

Each row is `{ name, speed, hue, density, glow, scale }`. `normalizePreset` copies `name` through `String(...)` and the five fields through `Number(...)`. A `quality` property on the input is dropped. `saveInto` appends. `deleteNamed` removes every row of that mode whose `name` matches. `parseStore` of corrupt JSON yields the empty document. Missing modes become `[]`. There is no schema version and no migration; this is the only shape.

`readStore(storage)` / `writeStore(storage, store)` take a Storage-like object. `main.js` passes `localStorage`. Tests call `parseStore` / `serialize` with no browser.

**S** and the Save button append `{ name: 'preset ' + serial, ...look }` of the current mode only. The serial starts at 1 and lives in memory. No `prompt()`, no file dialog, no preset files. Load copies the five numbers onto the live look and calls `bindLook`. Delete writes the store and rebinds the dropdown.

### Start sequence

DOM and CSS, not a sixth shader and not text inside the fragment shader. The canvas may already be drawing Mode 1 under an opaque black overlay. The overlay fades out. The whole intro is under four seconds. The shipped timing is a 3.6s animation and `setTimeout(..., 3800)` to remove the node. Keep both under 4s.

`#intro` is `position: fixed; inset: 0; z-index: 4; pointer-events: none; background: #000`, with the sentence `Press M for menu`. `pointer-events: none` so the overlay does not eat clicks. Listeners are registered at module init, before the timeout, and they are not removed when the overlay ends. Keys work on the first frame.

`z-index`: intro 4, menu 5, so the panel stays readable during the fade.

`file:` does not try to be a working lab. A tiny inline script in `<head>` sets `document.documentElement.dataset.file = '1'` when `location.protocol === 'file:'`. The help node is hidden unless that attribute is set, and it is not `pointer-events: none`, so when it is shown it covers the lab:

```css
#file-help {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 6;
  margin: 0;
  padding: 12vh 10vw;
  background: #000;
  color: #f4f0ff;
  font: 22px/1.45 system-ui, sans-serif;
}
html[data-file] #file-help {
  display: block;
}
```

```html
<p id="file-help">This page was opened as a file. Run start_this_baby.bat in this folder so the lab is served over http.</p>
```

Without `html[data-file] #file-help { display: block }`, an implementer can leave the paragraph always visible or never visible. Both are wrong. An `http://127.0.0.1:8080/` load keeps `#file-help` at `display: none`. A `file:` load shows it on top of the canvas and the menu.

Favicon is `<link rel="icon" href="data:,">` so a missing icon is not a 404 in the page’s error list.

Do not gate `addEventListener` on the fade. Do not pause the live clock for the intro.

## Recording sequence, codec probe, bitrates, and the in-memory versus file-stream choice

### What not to import

`canvas-record@6.0.1` `package.json` exports only `"."`, which re-exports `src/Recorder.js` and `export * as Encoders from "./src/encoders/index.js"`. That barrel includes `FFmpegEncoder`, whose `init` dynamically imports `@ffmpeg/ffmpeg` and `@ffmpeg/util`. Importing the package root or the Encoders barrel puts FFmpeg on the module graph. Do not do either. Never construct `FFmpegEncoder`. Never import `MP4WasmEncoder` (a second muxer).

Deep-import only:

- `canvas-record/src/Recorder.js`
- `canvas-record/src/encoders/WebCodecsEncoder.js`
- `canvas-record/src/encoders/H264MP4Encoder.js`

`Recorder.js` itself imports `WebCodecsEncoder`, `H264MP4Encoder`, `GIFEncoder`, and `FrameEncoder`. It does not import `FFmpegEncoder.js`. GIF and frame encoders ride along as unused constructors. That is acceptable. FFmpeg is not.

Those deep specifiers need Vite aliases (see Build). The dynamic `import()` calls live inside `createRecorder`, which `toggleRecord` calls on the first press. `main.js` does not statically import `canvas-record`.

### Bitrate table

```js
export const BITRATES = {
  low: 35_000_000,
  medium: 55_000_000,
  high: 90_000_000,
};

export function bitrateFor(quality) {
  return BITRATES[quality] ?? BITRATES.medium;
}
```

`src/record.js` must contain a comment a reviewer can grep, next to the options builder:

```js
// canvas-record estimateBitRate(1920, 1080, 60, 4, "variable") is 26000000.
// It is applied before encoderOptions is spread. A take left on that estimate fails review.
```

The arithmetic, from `node_modules/canvas-record/src/utils.js` `estimateBitRate`: `width * height * frameRate * motionRank * 0.07 * (variable ? 0.75 : 1)`, then rounded to the nearest `1_000_000` when the value is at least `1_000_000`.

`1920 * 1080 * 60 * 4 * 0.07 * 0.75 = 26_127_360`, which rounds to `26_000_000`. That is the ~26 Mbps figure. It is not a guess.

`WebCodecsEncoder.init` in canvas-record 6.0.1 builds the mediabunny source like this (order is the spec, not an illustration):

```js
const videoSource = new VideoSampleSource({
  bitrate: estimateBitRate(
    this.width,
    this.height,
    this.frameRate,
    4,
    this.encoderOptions?.bitrateMode,
  ),
  keyFrameInterval: this.groupOfPictures / this.frameRate,
  alpha: this.alpha,
  ...this.encoderOptions,
  codec: videoCodec,
  fullCodecString: codec,
});
```

The spread of `encoderOptions` overwrites `bitrate`. Keys after the spread (`codec`, `fullCodecString`) do not overwrite `bitrate`, `bitrateMode`, `latencyMode`, or `hardwareAcceleration`. Passing `encoderOptions.bitrate` of 35, 55, or 90 Mbps is what kills the estimate. Omitting `bitrate` leaves `26_000_000`. A review that sees a log or a comment-free path still on that estimate fails the take.

`H264MP4Encoder.init` does the same shape with `kbps: estimateBitRate(...) / 1000` and then `...this.encoderOptions`. The wasm options object is `{ kbps: bitrate / 1000 }` and must not also carry a `bitrate` field (the test asserts `'bitrate' in wasm === false`). `kbps` for High is `90000`. That path is degraded. Chromium WebCodecs is the quality target.

WebCodecs options:

```js
{
  bitrate,             // 35e6, 55e6, or 90e6
  bitrateMode: 'variable',
  latencyMode: 'quality',
  codec,               // full string, see below
  hardwareAcceleration,
}
```

Do not set `latencyMode: "realtime"`. Chrome may drop frames. The record clock waits on `step()`, so a quality encode that is slower than realtime still produces a 60 fps file.

### Codec string versus the short name

Pass `encoderOptions.codec` as the full string `avc1.640034` or `avc1.640033`. canvas-record reads that into a local `codec` before the spread, then sets mediabunny’s `codec` to the short name `"avc"` and `fullCodecString` to the full string. mediabunny `buildVideoEncoderConfigs` uses `fullCodecString` as `VideoEncoderConfig.codec` when it is present (`node_modules/mediabunny/src/encode.ts`).

Do not pass `codec: "avc"` yourself. canvas-record takes the substring before the first dot and sets the short name only when that substring `startsWith("avc1")`. `"avc"` does not match, so `videoCodec` stays undefined. The post-spread `codec` property is that undefined value. `validateVideoEncodingConfig` then throws `Invalid video codec 'undefined'` before the `fullCodecString` check. (`inferCodecFromCodecString("avc")` would also return null, because only the `avc1` / `avc3` prefixes map to `"avc"`, but that check is not the one that fails first.) `encoderOptions.codec` is the full `avc1.64…` string. Do not pass Baseline (`avc1.42….`), Main (`avc1.4d….`), or High 4.2 (`avc1.64002A`). 90 Mbps does not fit High 4.2.

From mediabunny’s `AVC_LEVEL_TABLE` in `codec.ts`:

| Level | level_idc | Max bitrate |
| --- | --- | --- |
| 4.2 | `0x2A` (42) | 50 Mbps |
| 5 | `0x32` (50) | 135 Mbps |
| 5.1 | `0x33` (51) | 240 Mbps |
| 5.2 | `0x34` (52) | 240 Mbps |

`avc1.640034` is High (`0x64`), constraint byte `00`, level `0x34` (5.2). `avc1.640033` is High 5.1. 90 Mbps fits in 5, 5.1, and 5.2. It does not fit in 4.2. 1080p is `ceil(1920/16) * ceil(1080/16) = 8160` macroblocks, which is under level 4.2’s 8704 macroblock cap. Resolution alone does not force level 5. The bitrate does. Do not add `avc1.640032` (level 5.0) to the ladder. The locked pair is 5.2, then 5.1 only if the probe fails.

`buildVideoCodecString` is not on this path when `fullCodecString` is set. If it were, `AVC_LEVEL_TABLE.find` returns the first row that fits both macroblocks and bitrate. Level 4 (`0x28`) caps at 20 Mbps. Level 4.1 (`0x29`) is 8192 macroblocks and 50 Mbps, so 8160 macroblocks at 26 Mbps match 4.1, not 4.2 (`0x2A`). 90 Mbps misses the 50 Mbps cap and matches level 5 (`0x32`, `avc1.640032`). The library’s automatic string therefore never emits level_idc 42 for this frame size. A container level_idc of 42 is the encoder’s SPS, not `estimateBitRate` and not that walk. Passing `fullCodecString` skips the walk. Do not switch to the automatic string to chase a level.

### Probe

Candidates, in this order, each with `width: 1920`, `height: 1080`, `bitrate` = the selected rate, `framerate: 60`, `bitrateMode: "variable"`, `latencyMode: "quality"`:

1. `avc1.640034` + `prefer-hardware`
2. `avc1.640034` + `no-preference`
3. `avc1.640033` + `prefer-hardware`
4. `avc1.640033` + `no-preference`

Chrome treats `prefer-hardware` as a requirement. A failed probe must fall through, not abort the take. `isConfigSupported` rejecting is a failed candidate, not a failed take. Catch per candidate and continue.

```js
export const CODEC_CANDIDATES = ['avc1.640034', 'avc1.640033'];
export const HARDWARE_CANDIDATES = ['prefer-hardware', 'no-preference'];

export async function probeEncoderConfig(bitrate, isSupported) {
  for (const codec of CODEC_CANDIDATES) {
    for (const hardwareAcceleration of HARDWARE_CANDIDATES) {
      try {
        const supported = await isSupported({
          codec,
          width: 1920,
          height: 1080,
          bitrate,
          framerate: FRAME_RATE,
          bitrateMode: 'variable',
          latencyMode: 'quality',
          hardwareAcceleration,
        });
        if (supported) return { codec, hardwareAcceleration };
      } catch (error) {
        console.warn('tripulator-2 probe failed', codec, hardwareAcceleration, error);
      }
    }
  }
  console.warn('tripulator-2 probe exhausted; last attempt keeps the selected bitrate', bitrate);
  return { codec: CODEC_CANDIDATES[0], hardwareAcceleration: HARDWARE_CANDIDATES[1] };
}
```

The exhausted-probe return is still `avc1.640034` + `no-preference` at the selected bitrate. It is not the 26 Mbps estimate and it is not a fifth codec. A later `start` failure follows the file-stream split below: `AbortError` returns to the live clock, any other throw tries one in-browser recorder, and if that `start` also throws the take ends and the live clock resumes. It does not substitute `26_000_000`.

Skip the probe when `VideoEncoder` is missing. Use `H264MP4Encoder` and `kbps`.

Log every attempt that is actually used:

```js
console.info('tripulator-2 encoder', probe.codec, probe.hardwareAcceleration, bitrate);
```

A missing log, or a log of `26000000`, fails review. A log of `90000000` with `avc1.640034` proves the config. It does not prove the SPS. See Open Questions.

mediabunny, after configure, replaces the container codec with the SPS the encoder actually wrote (`media-source.ts`: “correct the codec string based on the actual bitstream data”). ffprobe level is the encoder’s `level_idc`, not a copy of the string we passed. That is why a correct config can still show up as level 42. Do not “fix” that by changing the probe order.

### Session

`Recorder` options that override library defaults (the library default `duration` is 10 seconds and the default `frameRate` is 30; both are wrong for this lab):

```js
new Recorder(gl, {
  name: 'tripulator-2',
  duration: Infinity,
  frameRate: 60,
  extension: 'mp4',
  target: stream ? 'file-system' : 'in-browser',
  download: !stream,
  encoder,          // WebCodecsEncoder or H264MP4Encoder instance
  encoderOptions,   // from encoderOptionsFor
});
```

Pass `session.gl`, the WebGL2 context, not the canvas element and not a 2D context. canvas-record reads `context.canvas` and, for `videoFrame`, builds a `VideoFrame` from that canvas. The menu is DOM. It is not in the drawing buffer. Do not `drawImage` the page. Do not composite lil-gui into the canvas.

`duration: Infinity` keeps `step()` from auto-stopping at the library’s 10 second default (`frame < frameTotal` stays true). The Stop button is the only stop. `frameRate: 60` matches `advance(1/60)`.

### File stream versus RAM

`canStreamToFile()` is `typeof window.showSaveFilePicker === 'function'`.

When that is true and `VideoEncoder` exists, construct the recorder with `target: 'file-system'` and `download: false`, then `await recorder.start({ initOnly: true })`. canvas-record calls `showSaveFilePicker` inside `WebCodecsEncoder.init`. On a writable stream, mediabunny’s MP4 `fastStart` is `false` (the library sets `fastStart: this.writableFileStream ? false : "in-memory"`). One copy, on disk. Do not also start an in-browser recorder when that stream exists.

Check `recordCancel` before any of the three outcomes below, and again before constructing an in-browser recorder. If it is set, do not construct that recorder. If a `start` already resolved, `releaseUnstarted` that instance and return to the live clock.

Three different failures. Do not treat them as one catch.

1. Save-dialog cancel. `showSaveFilePicker` rejects with `error.name === 'AbortError'`. That is the user abandoning the take, not a lost user activation. `console.info('tripulator-2 save dialog canceled')`, set `recordCancel`, and return to the live clock. Do not construct the in-browser recorder. `start` did not resolve, so there is no muxer to finalize.
2. Any other throw from the file-system `createRecorder` / `start` (including a user-activation expiry such as `NotAllowedError`). Only if `recordCancel` is still false: `console.warn` the error and fall through to exactly one in-browser recorder. Do not leave that error as a silent abort of a take the user still wanted. If `recordCancel` is already set, do not fall through.
3. `start({ initOnly: true })` resolves, but `recorder.encoder.writableFileStream` is nullish. This is not a throw. `Encoder.getWritableFileStream` (`canvas-record/src/encoders/Encoder.js`) returns with no value unless `fileHandle.queryPermission({ mode: "readwrite" }) === "granted"`. `WebCodecsEncoder.init` then still finishes: `fastStart` becomes `"in-memory"` and the target becomes `BufferTarget`. The app constructed that recorder with `download: false`, and `Recorder.stop` calls `downloadBlob` only when `this.download && buffer`. The chosen file is never written and the buffer would be discarded. The app can see the field: it is `writableFileStream` on the `WebCodecsEncoder` instance passed into `Recorder`. After a resolved file-system `start`, if that field is nullish, `console.warn('tripulator-2 file stream missing after start')` and `releaseUnstarted` (defined below). Do not call `recorder.stop()`. Then, only if `recordCancel` is still false, fall through to exactly one in-browser recorder with `download: true`. Do not enter `runRecordLoop` on the file-system instance. Do not start that second recorder when `writableFileStream` is set.

`releaseUnstarted` is the only cleanup for a recorder that has never encoded a frame. `WebCodecsEncoder.encode` calls `this.muxer.start()` only when `number === 0`. `init` creates the `Output` and does not start it. `Recorder.start({ initOnly: true })` sets status to `Recording` and returns without `step()`. `Recorder.stop` then calls `encoder.stop()`, which is `await this.muxer.finalize()`. mediabunny `Output.finalize` throws `Cannot finalize before starting` while `state === 'pending'` (`node_modules/mediabunny/src/output.ts`). `Output.cancel()` from `pending` does not throw that error. `Recorder` does not call `cancel`.

```js
async function releaseUnstarted(recorder) {
  const cancel = recorder?.encoder?.muxer?.cancel;
  if (typeof cancel === 'function') {
    try {
      await cancel.call(recorder.encoder.muxer);
    } catch (error) {
      console.warn('tripulator-2 cancel unstarted muxer', error);
    }
  }
}
```

Do not call `recorder.stop()` or `encoder.stop()` inside `releaseUnstarted`. A throw from `cancel` is a warning. It is not the end of the take, and it must not skip the in-browser fallback when `recordCancel` is false. Drop the reference after `cancel` returns or throws. The real `recorder.stop()`, which finalizes, runs only after `runRecordLoop` has completed at least one `step` (that `step` is what calls `muxer.start()`).

In-browser: `target: 'in-browser'`, `download: true`. `stop()` returns a buffer and `downloadBlob` saves it. `fastStart: "in-memory"` holds a second copy of that buffer. High is 90 Mbps = 11.25 MB/s = 675 MB per minute, and the fast-start copy makes the resident cost about 1.35 GB per minute. That is why the disabled Recording row says long High takes want the save dialog, and why in-memory High takes are short-lived. Do not set `download: true` on the file-system target (that would keep the RAM copy on purpose). Do not try a third recorder if the in-browser `start` throws.

Wasm `H264MP4Encoder.stop` reads the file back from the wasm FS. That path is always in memory. It is only taken when `VideoEncoder` is absent.

### Busy flag

A second press while a stop is in flight must not construct another recorder. `recordBusy` is not held for the whole take: if it were, the Stop press during the loop could not be told apart from a press during `stop()`. `recording` stays false until the loop is about to run, matching the clock diagram. Stop during probe, import, or the save dialog is not swallowed.

Flags: `recordBusy`, `recordStarting`, `recordStopping`, `recording`, `recordCancel`. All start false. The button shows `Stop` from the moment a start is requested, including the window before the loop, so the user can abandon it. `recordStarting` is the predicate for that window. `recordStopping` is a different predicate. `toggleRecord` tests them in the order below, so a press while `stop()` is in flight hits step 1 and returns without setting `recordCancel` even though `recording` is already false. The start-window check does not steal that press.

1. If `recordStopping` (`stop()` after the loop is in flight): return. Do not set `recordCancel`. Do not construct a recorder. Do not clear `recordBusy`. Step 3 sets `recordStopping` and clears `recording` before it returns, and the original call then awaits `recorder.stop()` with `recordStopping` still true.
2. If `recordStarting` (start is in flight: probe, import, or picker; `recording` is still false): set `recordCancel = true` and return. Leave `recordBusy` and `recordStarting` true. Do not construct another recorder.
3. If `recording` (this press is Stop during the loop): set `recording = false`, set `recordBusy = true`, set `recordStopping = true`, set `recordStarting = false`, set the button back to `Record`, return. Do not construct a recorder here. The flags are set before this function returns.
4. Start: set `recordBusy = true`, `recordStarting = true`, `recordStopping = false`, `recordCancel = false`, leave `recording` false. Set the button to `Stop`. `cancelAnimationFrame` the live id. Capture `clock = simTime`.
5. Probe (WebCodecs only) and dynamic-import. After each await, if `recordCancel`, do not call `start` and do not build an in-browser recorder.
6. File-system attempt when the save dialog exists and `VideoEncoder` exists. Check `recordCancel` before the attempt continues and again before any fallback. `AbortError` sets `recordCancel` and does not fall back. If `recordCancel` is set and a `start` already resolved, `releaseUnstarted` and return to the live clock. If `recordCancel` is still false and the attempt threw some other error, or `start` resolved with a nullish `writableFileStream`, `releaseUnstarted` that instance and fall through to one in-browser recorder with `download: true`. A resolved start that has a writable stream does not start a second recorder. Do not call `recorder.stop()` on any of these unstarted instances.
7. If `recordCancel` is set, skip the in-browser fallback. If a recorder was already started, `releaseUnstarted` and do not enter `runRecordLoop`.
8. If there is still no recorder and `recordCancel` is false, construct one in-browser recorder and `start({ initOnly: true })`. If that throws, `console.error` and finish. Do not try a third recorder. If `recordCancel` became true during that `start`, `releaseUnstarted` and do not enter the loop. A throw from `releaseUnstarted` does not change that: still no loop, and still no third recorder.
9. Otherwise set `recording = true`, set `recordStarting = false`, then set `recordBusy = false` so a Stop press hits step 3 rather than step 2. Run `runRecordLoop`: `paint(clock)`, `await recorder.step()`, `clock += 1/60`. The first `step` is what starts the muxer.
10. When the loop ends, set `recordStopping = true` and `recordBusy = true` before `await recorder.stop()`. This `stop()` is legal: the loop body ran at least one `step` (`recording` was set true immediately before the loop, so the first iteration enters before another press can clear it). That `step` called `muxer.start()`.
11. `finally`: `recording = false`, `recordCancel = false`, `recordBusy = false`, `recordStarting = false`, `recordStopping = false`, button label `Record`, one live rAF. Set `simTime = clock` only if the loop ran. A cancelled start does not move `simTime`. A thrown post-loop `stop` still lands here and does not leave the canvas stuck. `recordCancel` is not consulted to skip that post-loop `stop()`.

```mermaid
sequenceDiagram
  participant UI as Record button
  participant Main as main.js
  participant Probe as probeEncoderConfig
  participant Rec as canvas-record
  participant GL as WebGL2 canvas
  UI->>Main: click
  Main->>Main: recordStarting, recording stays false, button Stop
  Main->>Probe: four candidates, catch per failure
  UI->>Main: Stop during start
  Main->>Main: recordCancel, recordBusy stays true
  alt recordCancel
    Main->>Main: releaseUnstarted if start resolved, no in-browser recorder
  else AbortError from showSaveFilePicker
    Main->>Main: recordCancel, no in-browser recorder
  else other throw or writableFileStream missing
    Main->>Main: releaseUnstarted, not recorder.stop
    Main->>Rec: one in-browser start, download true
    Main->>Main: recording = true, recordBusy = false
  else writable stream present
    Main->>Main: keep that recorder, recording = true, recordBusy = false
  end
  opt loop only after recording becomes true
    Main->>GL: draw at clock
    Main->>Rec: await step
    Note over Rec: first step calls muxer.start
    Main->>Main: clock += 1/60
    UI->>Main: Stop
    Main->>Main: recording = false, recordStopping = true, return
    Main->>Rec: await stop
  end
  Main->>Main: clear flags, resume one rAF
```

## Data model

No server schema. The only document is the `localStorage` value.

| Key | Type | Notes |
| --- | --- | --- |
| `tripulator-2-presets` | JSON object | five mode keys, each an array |

Row fields: `name` string, `speed` `hue` `density` `glow` `scale` numbers. No `quality`, no `mode` inside the row (the key is the mode), no timestamps, no version.

Migration: none. Corrupt or missing data becomes five empty arrays. Extra JSON fields are dropped by `normalizePreset`. Reloading the page re-reads the key in `main.js` before the first paint’s preset dropdown bind.

Quality lives only on `params.quality` for the page session. Default `medium`. Refresh resets it. That is intentional.

## Build, `base: './'`, and `start_this_baby.bat`

### Node and npm

Node 22.x, whatever is already installed. Do not upgrade. `.npmrc`:

```
save-exact=true
engine-strict=false
```

`engine-strict=false` is required. canvas-record 6.0.1 `engines.node` is `>=26.0.0`, and a strict install on Node 22 fails. `save-exact=true` keeps the pin honest.

`package.json` dependencies already on the tree: `lil-gui` `0.21.0`, `vite` `8.4.0` (dev), `canvas-record` `6.0.1` with no caret. Do not add `three`, `@ffmpeg/ffmpeg`, `@ffmpeg/core`, or a test runner. `npm test` is `node --test` on the three files under `test/`. `"type": "module"`.

### Vite

`vite.config.js` normative shape, from the tree:

- `base: './'` so `dist/index.html` references `./assets/...`. A `file:` open of `dist` is still the wrong way to run the lab (the bat is), but the build must not emit root-absolute asset URLs.
- Aliases, because the package exports map has no deep paths:
  - `h264-mp4-encoder` → `node_modules/h264-mp4-encoder/embuild/dist/h264-mp4-encoder.web.js` (the package `main` is the Node build, which cannot be the browser bundle).
  - `canvas-record/src/Recorder.js`
  - `canvas-record/src/encoders/WebCodecsEncoder.js`
  - `canvas-record/src/encoders/H264MP4Encoder.js`
- A transform plugin that appends `export default HME;` to `h264-mp4-encoder.web.js` when that text is missing. The web bundle assigns `var HME` and does not ES-export it. `H264MP4Encoder.js` does `import("h264-mp4-encoder")` and takes `.default`.
- `build.target: 'es2022'`.
- `build.rollupOptions.external: [/^@ffmpeg\//]` so a mistaken barrel import cannot inline ffmpeg. The real guarantee is still “do not import the barrel.”

`index.html` dev script stays `<script type="module" src="/src/main.js"></script>`. Vite rewrites it in the build. Do not hardcode `/assets/`.

PR 1’s `index.html` includes the canvas (`width="1920" height="1080"`, id `stage`), the black page, and `#menu` with the fixed CSS and the `.lil-gui` variables above, so PR 5 can mount the GUI without editing `index.html` (that file is not on PR 5’s list). Favicon, `#intro`, and `#file-help` land in PR 7, which owns `index.html` again.

### The bat

`start_this_baby.bat` does not call `vite` or `npm`.

- `cd` to the script directory.
- If `dist\index.html` is missing, print an error and `exit /b 1`.
- Serve `dist\` with `py -3 -m http.server 8080 --bind 127.0.0.1`.
- Bind is loopback. Do not bind `0.0.0.0`.
- If port 8080 is already accepting connections, open `http://127.0.0.1:8080/` and exit without a second server.
- Otherwise start the server in its own window and open that URL.

The tree’s bat also falls back to serving the repo root when `dist\index.html` is missing. That is not the spec. Bare imports do not run under Python, and the plan says the bat serves `dist/`. A missing `dist` is an error.

### Tests

`npm test` and `npm run build` exit 0. Tests import shipped modules. They do not reimplement the table.

`test/bitrate.test.js` imports `BITRATES`, `CODEC_CANDIDATES`, `HARDWARE_CANDIDATES`, `bitrateFor`, `encoderOptionsFor`, `probeEncoderConfig` from `src/record.js`. It asserts the three bitrates, `bitrateMode`, `latencyMode`, wasm `kbps === bitrate / 1000`, and the four-deep probe order (a stub `isSupported` that returns true only for `avc1.640033` + `no-preference` must see all four pairs first). A second stub throws on `avc1.640034` + `prefer-hardware` and returns true on the next pair (`avc1.640034` + `no-preference`). `probeEncoderConfig` must resolve to that next pair and must not reject. The four-pair order test stays. It `readFileSync`s `src/record.js`, `src/main.js`, `src/menu.js`, and `package.json` and checks: dependency `canvas-record` is `6.0.1`, no `FFmpegEncoder` string in `record.js`, no `requestAnimationFrame` in `record.js`, both encoder class names, `kbps: bitrate / 1000`, the codec and hardware strings in the locked order, the digits `26000000` within 600 characters of `function encoderOptionsFor` (the comment next to the options builder; a log line alone does not satisfy this assertion), `initOnly: true` and `recordBusy = true` in `main.js`, the `KeyR` handler calls `randomizeCurrent` and does not call `toggleRecord`, the menu title, the Recording sentence, and a Record button. Those menu and `KeyR` lines are PR 5’s. PR 6 depends on PR 5, so the test reads the menu PR 5 landed instead of a menu PR 6 invented on top of PR 1.

`test/presets.test.js` imports `parseStore`, `serialize`, `saveInto`, `emptyStore`, `PRESET_KEY` and the five `FRAG` strings plus `PALETTE_GLSL`. Round-trip a fractal preset that also carries `quality: 'high'` and assert `quality` is `undefined` and the keys are only `name` and the five fields. Assert randomize at `rand = 0` hits the minima and at `0.999` stays inside the maxima. Assert the palette expression, the absence of `mtyGWy`, each `MAX_I`, mandala `0.02 / d` and `col * d * uGlow`, fractal abs/swap and `pow(0.01 / d, uGlow)`, kaleido `atan` and the layered sine and `exp(-length(uv0) * 3.0) * uGlow`, tunnel `1.0 / (r + 0.001)`, organic `exp(-length(uv0))`, and the five density defaults.

`test/record-loop.test.js` imports `runRecordLoop` and `FRAME_RATE`. Three frames record the order `render`, `step`, `advance(1/60)`. The function source does not contain `requestAnimationFrame`.

Shader checks live in `test/presets.test.js` so the file map stays the three test files. Do not add Vitest, Playwright, or a GPU harness. The Chromium High take is a manual smoke step in PR 7 when a browser is available.

### Smoke (PR 7, from `Sprint-1`)

1. `npm test` exits 0.
2. `npm run build` exits 0 and writes `dist/index.html`.
3. `dist/` has no `ffmpeg-core`. `src/` does not import `three`, `FFmpegEncoder`, or `@ffmpeg`.
4. Node tests cover the bitrate table, the preset shape, and render-then-step.
5. Served page: Mode 1 is visible after the intro, **M** toggles a readable menu, **1–5** are five different pictures, **S** / Load / Delete round-trip, **R** changes the current mode only.
6. A Chromium High take of a few seconds probes as 1920×1080 H.264. The console line names the codec, the hardware hint, and the bitrate. If WebCodecs cannot configure, the log says which fallback ran. A silent 26 Mbps file is a failure.

## API / interface changes

This is a new lab, not a change to Tripulator-1. The public surface is the page, the keys, and these module exports. No network API.

| Module | Exports used by the app or the tests |
| --- | --- |
| `params.js` | `MODES`, `RANGES`, `DENSITY`, `createParams`, `randomizeLook`, `scaleRange` |
| `presets.js` | `PRESET_KEY`, `emptyStore`, `normalizePreset`, `saveInto`, `deleteNamed`, `serialize`, `parseStore`, `readStore`, `writeStore` |
| `palette.js` | `PALETTE_GLSL`, `shaderSource` |
| `modes/*.js` | `FRAG` |
| `gl.js` | `createContext`, `programFor`, `draw` |
| `menu.js` | `createMenu(params, container, actions)` returning `{ gui, bindLook, bindPresets, setRecording, show, hide }` |
| `record.js` | `FRAME_RATE`, `BITRATES`, `CODEC_CANDIDATES`, `HARDWARE_CANDIDATES`, `bitrateFor`, `encoderOptionsFor`, `probeEncoderConfig`, `runRecordLoop`, `canStreamToFile`, `createRecorder` |

`createMenu` actions are `jump`, `randomize`, `save`, `load`, `remove`, `toggleRecord`. PR 5 may pass a `toggleRecord` that returns immediately until PR 6.

`encoderOptionsFor(quality, { webCodecs, codec, hardwareAcceleration })` returns the WebCodecs object or `{ kbps }`. It does not read the DOM.

## Alternatives considered

These stay rejected. They are recorded so a later change does not “simplify” into them.

### Three.js fullscreen quad

A `THREE.Scene`, an orthographic camera, and a `ShaderMaterial` would draw the same triangle. Tripulator-1 already had that stack, and the menu shell and the fixed 1920×1080 canvas could have been copied with it. Cost: a scene graph, a second place for pixel ratio and color space to go wrong, and a dependency the plan forbids. The WebGL2 path is about thirty lines in `gl.js` and cannot grow an effect composer. Rejected. `package.json` must not depend on `three`. App source must not import it.

### Record inside `requestAnimationFrame` with `latencyMode: "realtime"`

The usual canvas-record example ticks with rAF and lets `step` run once per vsync, often with the library’s realtime latency hint. That keeps the app simpler and matches the live clock automatically. Chrome may drop frames to hold realtime, and the shader time then follows wall time instead of 1/60, so a slow quality encode changes the picture’s speed. The plan wants a 60 fps file even when the encode is slower than realtime. Rejected. `initOnly`, render, `await step()`, then add 1/60. `latencyMode: "quality"`.

### One shared look, or a mode base class plus a GLSL preprocessor

One `params.look` object and a `#define MODE` preamble would make the sliders and the preset document smaller. It also makes randomize and presets smear every mode, and it is the “small abstraction” that becomes a mode class. The plan forbids both. Five look objects and five strings that only share `shaderSource` are the design. Rejected.

A fourth rejected path, not expanded here: `FFmpegEncoder` or any second muxer. canvas-record already contains it. Using it pulls `@ffmpeg` into a lab that pinned WebCodecs and a wasm H.264 fallback instead.

## Security and privacy

Threat model: a local user on this machine, plus whatever a browser extension or another process can do to `127.0.0.1`. There is no account, no upload, and no telemetry endpoint.

| Asset | Handling |
| --- | --- |
| Presets | `localStorage` on the origin that served the page. The bat binds `127.0.0.1`, so the origin is `http://127.0.0.1:8080`, not a LAN interface and not a shared host. |
| Video | Save picker writes a user-chosen path, or the browser downloads a file. Neither is uploaded. The buffer is the canvas, not the DOM, so the menu, preset names, and keystrokes are not in the file. |
| `file:` | Shown instructions, not a supported origin. `localStorage` on an opaque origin is a different store. Do not try to make `file:` succeed. |
| Dependencies | No CDN scripts. Runtime dependencies are lil-gui and canvas-record (and, transitively, mediabunny, media-codecs, h264-mp4-encoder, gifenc). `@ffmpeg` may exist in `node_modules` because canvas-record depends on it. It must not be in `dist/`. |
| Save dialog | `showSaveFilePicker` is a user gesture from the Record button. `AbortError` cancels the take. Any other throw, and a resolved start with no writable stream, fall back once to a local download. It does not retry against another origin. |

Preset names are dropdown labels, not HTML and not shader source. Do not interpolate a preset name into GLSL.

The Python server is a static file server for `dist/`. It must not grow a POST handler or a preset API.

## Observability

No metrics backend, no analytics, no remote log. The signals are console lines and the Node tests.

| Event | Signal |
| --- | --- |
| Probe candidate throws | `console.warn('tripulator-2 probe failed', codec, hardwareAcceleration, error)` |
| Probe exhausted | `console.warn` including the selected bitrate, which is still 35, 55, or 90 Mbps |
| Encoder actually started | `console.info('tripulator-2 encoder', codec, hardwareAcceleration, bitrate)` |
| Save dialog `AbortError` | `console.info('tripulator-2 save dialog canceled')`. No in-browser recorder. |
| Other file-stream `start` throw | `console.warn` the error, then one in-browser fallback |
| File-system `start` resolves with no `writableFileStream` | `console.warn('tripulator-2 file stream missing after start')`, `releaseUnstarted` (`muxer.cancel`, never `recorder.stop`), then one in-browser fallback unless `recordCancel` |
| `muxer.cancel` on an unstarted output throws | `console.warn('tripulator-2 cancel unstarted muxer', error)`. Does not skip the fallback and does not end the take by itself. |
| Record failure | `console.error` |
| Shader or link failure | thrown `Error` with the info log |
| Silent 26 Mbps | review failure. The comment in `record.js` names `26000000`. The info line must print the table bitrate. A take with no info line, or an info line of `26000000`, fails review. |

There is no alert rule. The user is the observer. Manual smoke uses ffprobe (or the browser’s media info) for 1920×1080 and H.264, and compares the average bitrate to the info line. An unverified local report of level_idc 42 when the info line says `avc1.640034` and `90000000` is the Open Question, not a cue to delete the log or to change the probe. The repo does not contain that ffprobe output.

Node tests do not need a GPU, a display, or `localStorage`.

## Rollout

There is no production cluster and no feature flag. The quality dropdown is the user control. The rollout is the PR stack.

1. `/execute-plan --no-graphite` on this document.
2. This repo has no `origin` (`git remote` is empty on `Sprint-1`). Do not invent a GitHub remote. Do not write `.sprint/remote.json`. Base the level-0 branch (PR 1) on local `Sprint-1`.
3. Plain-git `--no-graphite` assembly also runs `git checkout main`, `git reset --hard origin/main`, and, per PR, `git push --force-with-lease origin "<branch>"`. Do not run those commands, and do not run `git fetch origin main`. A push failure is expected. It must not mark that PR failed, must not cascade-skip dependents, and must not stop the parent branch from advancing. Skipping that rule is what leaves no stack tip to merge.
4. Every multi-parent PR merges every listed parent, not only the first two. The skill’s diamond example merges only a second parent (`git merge <second-dep.commit_sha>`). That drops a locked behavior here. PR 5 lists PR 1, PR 3, and PR 4: base it on PR 4, then merge PR 3 and PR 1 if they are not already ancestors. PR 7 lists PR 2, PR 5, and PR 6: its base includes both PR 5 and PR 6 (and PR 2). Merge all three. Dropping PR 5 drops the menu. Dropping PR 6 drops the recorder.
5. Work lands on `execute-plan/...` branches. When the local stack tip exists, merge or cherry-pick it onto `Sprint-1` and check that branch out. The sprint is not done while the lab exists only on a stack branch.
6. Run the smoke list from `Sprint-1`.
7. Do not push. Do not commit a sample MP4.

Rollback is not merging the tip, or `git revert` on `Sprint-1`. There is no runtime flag to flip. A bad High encoder config is already isolated by the probe and the in-browser fallback; it is not a reason to ship a second recorder.

Staged behavior inside the stack is serial on `src/main.js`: a black shell, then mandala, then fractal and kaleidoscope, then tunnel and organic, then the menu, then recording, then the intro and the full smoke. PR 4 depends on PR 3, and PR 6 depends on PR 5, so `/execute-plan` does not run those pairs in parallel. Each PR builds.

## Key Decisions

- No Three.js. One WebGL2 context and a `useProgram` swap. A scene graph has nowhere to live.
- Pixel ratio 1 and a 1920×1080 buffer. CSS stretches the display. The file is the buffer.
- One palette string in `src/palette.js`, concatenated. No mode class and no GLSL preprocessor.
- Density is an integer CPU value on a `float` uniform, with `for (i < MAX)` and `break`. The program cache key is the mode id, so the slider does not recompile.
- Five look objects. Randomize, save, load, and delete touch the current mode only.
- Quality is a session-level Low/Medium/High map onto 35/55/90 Mbps and is not in the preset document.
- **R** randomizes. Record is a DOM button. The encoder reads the canvas.
- Menu contrast is light text on a dark widget, including the disabled Recording row (`opacity: 1` overrides lil-gui’s 0.5). `#menu` is the fixed container. `.lil-gui` is not restyled into overlapping rows.
- Live clock is rAF with a 50 ms clamp. Record clock starts at `simTime` and steps 1/60 after `await step()`.
- `encoderOptions` is spread after `estimateBitRate`, so the table bitrate overwrites `26_000_000`.
- Codec probe is `avc1.640034` then `avc1.640033`, and `prefer-hardware` then `no-preference`, catching a throw per candidate.
- `latencyMode: "quality"` and `bitrateMode: "variable"`. `duration: Infinity` and `frameRate: 60` override the library defaults.
- File stream when the save dialog exists (`fastStart` off). `AbortError` cancels. Any other throw, or a resolved start with no `writableFileStream`, falls back once to an in-memory download. Wasm `kbps` is `bitrate / 1000`.
- `recording` becomes true only when the loop is about to run. Stop during start sets `recordCancel` because `recordStarting` is set. A press during the post-loop `stop()` sees `recordStopping` and does not set `recordCancel` or start another recorder. `recorder.stop()` runs only after at least one `step`. An unstarted session is `muxer.cancel`, not `finalize`.
- Deep imports plus Vite aliases. Never the Encoders barrel, never `FFmpegEncoder`.
- Node 22 with `engine-strict=false`. canvas-record stays `6.0.1`.
- Stack base is local `Sprint-1`. No `origin`. Do not fetch, reset, or push to `origin`. A push failure must not fail the stack. Mode registration and the recorder are serial: PR 4 depends on PR 3, PR 6 depends on PR 5, and every multi-parent PR merges every parent.
- The Recording row is the exact sentence `Long High takes want the save dialog.` and the panel is wide enough that the string does not scroll.

## Risks and the mitigation already chosen

| Risk | Severity | Mitigation already chosen |
| --- | --- | --- |
| Fractal at 12 iterations misses frames at 1920×1080. | Medium | Cap stays 12. Lower the default (it is already 8), not the resolution. |
| `prefer-hardware` or 90 Mbps is rejected, or `isConfigSupported` throws. | High | Four-candidate probe, catch per candidate, then `no-preference`. Never keep `26_000_000` by dropping `encoderOptions.bitrate`. |
| An unverified local observation says a hardware encoder wrote High level_idc 42 at about 18.3 Mbps after a 90 Mbps / `avc1.640034` request. The repo has no ffprobe log of that take. The library’s own level walk would not emit 4.2 for this frame size. | High | Do not change the probe, the bitrate table, or the muxer. Log the requested config. Whether the file’s SPS must match that log is the Open Question. |
| In-memory High take exhausts RAM (675 MB/min, about twice that with fast-start). | High | Stream via the save dialog. The menu says long High takes want that dialog. Fallback stays in-memory and short. |
| Quality encode is slower than realtime. | Low | The loop awaits `step()` and stamps 1/60. The file is still 60 fps. The picture does not fast-forward. |
| User activation expires before `showSaveFilePicker` because the probe and the dynamic import await first. | Medium | A non-`AbortError` throw still falls back once to in-browser download. `AbortError` does not. Do not preload canvas-record at startup (the plan says import on first press). |
| `queryPermission` is not `"granted"`, so `getWritableFileStream` returns undefined and `start` still resolves with `download: false`. | High | Check `recorder.encoder.writableFileStream`. If it is missing, `releaseUnstarted` (`muxer.cancel`). Do not `recorder.stop()` before the first `step` (`Output.finalize` throws `Cannot finalize before starting`). Then one in-browser recorder, unless `recordCancel` is set. |
| Importing the package root pulls `FFmpegEncoder`. | High | Deep-import three files. Vite `external` for `@ffmpeg/` is only a backstop. |
| `h264-mp4-encoder` package `main` is the Node build, and the web file has no default export. | Medium | Alias to `h264-mp4-encoder.web.js` and append `export default HME` when missing. |
| A second Record press during `stop()` starts another encoder. | Medium | Step 3 sets `recordStopping` before `await recorder.stop()`. A press in that window hits step 1: return, do not set `recordCancel`, do not construct a recorder. |
| One slider object, or **R** bound to record, ships by habit. | High | Five looks. Tests read `main.js` and fail if `KeyR` calls `toggleRecord`. |
| `origin` is missing, so plain-git assembly fetches `origin/main`, resets `main`, and `git push --force-with-lease` fails. The skill then cascade-skips every later PR. | Process | Do not run `git fetch origin main`, `git checkout main`, `git reset --hard origin/main`, or `git push --force-with-lease origin`. A push failure must not mark a PR failed. Base PR 1 on local `Sprint-1`. Merge the tip back. Do not create a remote. |
| The bat serves the source tree and the page fails on bare imports. | Medium | Spec is `dist/` only. Missing `dist\index.html` exits 1. The tree’s source-tree fallback is not the spec. |

## Self-critique

Answers live here so they are part of the spec, not a side conversation.

- Three.js or a scene graph. Forbidden. `gl.js` is one context, one triangle, `programFor` keyed by mode id. No `three` dependency. Smoke greps `src/` for the import.
- Record loop uses rAF, encodes before the draw, or sets `latencyMode: "realtime"`. Forbidden. `start({ initOnly: true })`, `latencyMode: "quality"`, and `render(); await step(); advance(1/60)`. The only await in `runRecordLoop` is `await step()`. `src/record.js` must not contain the text `requestAnimationFrame`.
- 90 Mbps collapses to ~26 Mbps. Forbidden. `estimateBitRate(1920, 1080, 60, 4, "variable")` is `26_000_000`, assigned before `...encoderOptions`. The table value is `encoderOptions.bitrate` (wasm: `kbps`). A comment names `26000000`. The info log prints the table value. A silent estimate fails review.
- High 4.2 or Baseline gets selected. Forbidden as a choice we make. The probe requests `avc1.640034`, then `avc1.640033` only. 90 Mbps does not fit level 4.2’s 50 Mbps cap. If Chrome still writes level_idc 42, that is the Open Question. The ladder does not gain a 4.2 string and does not drop 5.2.
- `prefer-hardware` aborts the take. It must not. Chrome treats the hint as required. The probe tries it, catches a throw, then tries `no-preference` on the same codec before dropping to 5.1.
- Density recompiles the shader or the loop is unbounded. Forbidden. Constant `MAX_I`, `break` on the integer-valued uniform, caps 6 / 12 / 8 / 8, tunnel ring frequency 2–24 with no fold loop. Cache key is the mode id.
- One params object feeds every mode. Forbidden. `params.looks` has five objects. Randomize and presets take a mode argument and ignore the others. Quality is not a look field.
- **R** starts a recording. Forbidden. **R** calls `randomizeCurrent`. The Record control is a lil-gui button. The button is DOM. `VideoFrame` is built from the canvas.
- A long High take holds two copies. The stream path turns `fastStart` off. The in-memory path is the fallback, and the library’s in-memory fast-start is the second copy, which is why the menu says to use the dialog. `AbortError` does not fall back. Any other throw does, once, and only if `recordCancel` is still false. A resolved file-system start with no `writableFileStream` is the same fallback. Release that instance with `muxer.cancel`, not `recorder.stop()`, because `finalize` throws `Cannot finalize before starting` before the first `step`. A throw from that cancel does not skip the fallback. Do not set `download: true` while a real stream is open. Do not enter the loop on that file-system instance.
- Stop during start is not a second Record. `recordStarting` is true and `recording` is still false, so the press sets `recordCancel` and does not enter `runRecordLoop`. `live` does not reschedule while `recordBusy || recording`. A press while `recordStopping` returns without setting `recordCancel` and without constructing a recorder.
- A small abstraction becomes a mode class or a preprocessor. Forbidden. `shaderSource` concatenates one palette string into five bodies. It does not branch on mode. Modes do not share a base class.
- The intro is a sixth shader or it blocks keys. Forbidden. DOM overlay, 3.6s, `pointer-events: none`, listeners registered at import, not after the fade. `#file-help` is `display: none` unless `html[data-file]`, and then it covers the page. Favicon is `data:,`.
- `origin` does not exist. `/execute-plan --no-graphite`. Stack base is local `Sprint-1`. Do not fetch, checkout, reset, or push `origin`. A push failure must not cascade-skip. Merge every parent of a multi-parent PR. Merge the tip onto `Sprint-1`. Do not write `.sprint/remote.json`.

## Open Questions

1. Unverified local observation, not a measured artifact in `D:\code\tripulator-2`: someone reported that a High take which requested `encoderOptions.bitrate` `90_000_000`, codec `avc1.640034`, and `hardwareAcceleration: "prefer-hardware"` ffprobe’d as High profile, level_idc 42 (level 4.2), about 18.3 Mbps. The repo has no ffprobe line, no sample file, and no console log of that take. Do not treat 18.3 Mbps or level_idc 42 as a number the sprint must reproduce. It is not canvas-record’s `26_000_000` estimate. `buildVideoCodecString` would not choose level 4.2 for 8160 macroblocks at either 26 Mbps (first fit is level 4.1, `0x29`) or 90 Mbps (first fit is level 5, `0x32`). A level_idc of 42 would be the encoder SPS. mediabunny passes `fullCodecString` into `VideoEncoder.configure`, then `addPacket` overwrites `meta.decoderConfig.codec` from that SPS. The locked probe, the bitrate table, and the muxer stay as written. The question is which acceptance rule applies when the info line shows `90000000` and `avc1.640034`: the file only has to be 1920×1080 H.264 and not a silent 26 Mbps estimate, or the file’s average bitrate and SPS level also have to match the request. No replacement codec ladder is proposed.

No other locked choice is blocked. Do not replace the probe, the bitrate table, the muxer, or the five mode techniques while that question is open.

## References

- `D:\code\tripulator-2\docs\sprint-plan.md` (binding engineering plan)
- `D:\code\tripulator-2\docs\concept-brief.md` (locked product)
- `D:\code\tripulator-2\docs\Sprint-1-goal-prompt.md`
- `D:\code\tripulator-2\docs\Sprint-1-design-prompt.md`
- Sprint-1 sources: `src/gl.js`, `src/palette.js`, `src/params.js`, `src/presets.js`, `src/menu.js`, `src/record.js`, `src/main.js`, `src/modes/*.js`, `vite.config.js`, `index.html`, `start_this_baby.bat`, `test/*.test.js`
- canvas-record 6.0.1: `src/encoders/WebCodecsEncoder.js` (`VideoSampleSource` spread), `src/encoders/H264MP4Encoder.js` (`kbps` spread), `src/utils.js` `estimateBitRate`, `src/Recorder.js` (no `FFmpegEncoder` import; default `duration` 10 and `frameRate` 30), `src/encoders/index.js` (the barrel that exports `FFmpegEncoder`), package `exports` only `"."`
- mediabunny `src/encode.ts` `buildVideoEncoderConfigs` (`fullCodecString`) and `AVC_LEVEL_TABLE` in `src/codec.ts`
- mediabunny `src/media-source.ts` SPS codec rewrite (`extractVideoCodecString`)
- lil-gui 0.21 `dist/lil-gui.css` (`--widget-color`, `--text-color`, `--number-color`, `--string-color`, `--title-text-color`) and `GUI` constructor (`container` overrides `autoPlace`)
- h264-mp4-encoder 1.0.12 package `main` (Node build) versus `embuild/dist/h264-mp4-encoder.web.js`

## PR Plan

Two dependency edges change, because the old ones are mechanically wrong under `/execute-plan`. The runner parallelizes a level (default concurrency 4) and only uses numeric order when cherry-picking. It does not “implement in numeric order unless it parallelizes.”

- PR 4 now depends on PR 3, not only on PR 2. PR 3 and PR 4 both register modes in `src/main.js`. As siblings of PR 2 they are one level and run together. Cherry-picking one `main.js` onto the other can drop a mode from the map. Serial registration makes that level one PR wide.
- PR 6 now depends on PR 5, not only on PR 1. `test/bitrate.test.js` reads `src/menu.js` and the `KeyR` handler, which PR 5 lands (Laboratory title, Recording sentence, Record stub, randomize). A PR 6 based on PR 1 has to invent that menu, and replaying PR 5 later can drop the record loop. PR 6 stays the only PR that starts a recorder. PR 5’s Record control stays a disabled stub.

File-list additions, not new scope: PR 2 includes `src/palette.js` because the palette string is a module. PR 6 includes `package-lock.json` because pinning canvas-record rewrites the lockfile.

Every multi-parent branch merges every listed parent, not only the first two. PR 5’s base is PR 4, then merge PR 3 and PR 1 if they are not already ancestors. PR 7’s base includes both PR 5 and PR 6, and also PR 2. Merge all three. Dropping either PR 5 or PR 6 drops a locked behavior.

There is no `origin`. Stack base is local `Sprint-1`. Run `/execute-plan --no-graphite`. Do not run `git fetch origin main`, `git checkout main`, `git reset --hard origin/main`, or `git push --force-with-lease origin`. A push failure is expected and must not mark a PR failed or cascade-skip PR 2 through PR 7. Base PR 1 on local `Sprint-1`. After the local stack exists, merge or cherry-pick the tip onto `Sprint-1` and check that branch out. Do not push. Do not create `.sprint/remote.json`.

### PR 1: Scaffold the 1080p shader shell

- Files/components affected: package.json, package-lock.json, .npmrc, vite.config.js, index.html, src/main.js, src/gl.js, src/params.js, start_this_baby.bat
- Dependencies: None
- Description: Vite `base: './'`. One WebGL2 canvas at 1920×1080, pixel ratio 1, antialias, preserveDrawingBuffer. Black page. No Three.js. `params.js` holds five per-mode uniform sets at the plan defaults and a global quality of Medium. `npm run build` writes `dist/index.html`. The bat serves `dist/` and does not run Vite. Canvas clears to the first mode’s shader only after PR 2. Until then a black clear is enough. Verification: build exit 0, and app source does not import `three`. Also land the Vite aliases, the h264 default-export transform, and the `@ffmpeg` external in `vite.config.js` (PR 6’s deep imports need them). `index.html` includes `#menu` (`position: fixed; top: 0; right: 12px`), the `.lil-gui` contrast variables, and `.lil-gui .lil-controller.lil-disabled { opacity: 1 }` so the Recording row is not left at lil-gui’s 0.5. Do not restyle `.lil-gui` with `position`, `overflow`, and `white-space`. `.npmrc` is `engine-strict=false` and `save-exact=true`. Dependencies here are vite and lil-gui; canvas-record waits for PR 6. The bat serves `dist/` only and exits 1 if `dist\index.html` is missing.

### PR 2: Mandala and the shared palette

- Files/components affected: src/modes/mandala.js, src/palette.js, src/gl.js, src/main.js
- Dependencies: PR 1
- Description: Shared cosine palette string in `src/palette.js` (`shaderSource` concatenation, not a preprocessor). Mandala fragment uses `fract(uv * scale) - 0.5`, inverse glow `0.02 / d`, contribution multiplied by `uGlow`, radial palette, max 6, default 4, break on density. One fullscreen triangle. Time advances on the live clock. No bloom. Verification: a served frame is not a flat clear, and the shader source contains the palette and the inverse glow.

### PR 3: Fractal and kaleidoscope

- Files/components affected: src/modes/fractal.js, src/modes/kaleido.js, src/main.js
- Dependencies: PR 2
- Description: Fractal uses abs/swap folds and `pow(0.01 / d, glow)`, max 12, default 8. Kaleidoscope uses an angular fold and layered sine, max 8, default 5, and multiplies both the layered term and the bright core by `uGlow`. Same palette string. Same break-capped loop. **2** and **3** can switch once keys exist; until PR 5 a temporary key or a dev switch is acceptable only if PR 5 replaces it with the real menu. Verification: the two fragment sources differ in fold and glow, and neither exceeds its MAX.

### PR 4: Tunnel and organic

- Files/components affected: src/modes/tunnel.js, src/modes/organic.js, src/main.js
- Dependencies: PR 3
- Description: Tunnel uses `z = 1.0 / (r + 0.001)` and fract rings. Its density is ring frequency 2–24, default 8, not a fold count. Organic uses domain fold, `exp(-length(uv0))`, and a drifting palette phase, max 8, default 5, and multiplies the contribution by `uGlow`. Verification: tunnel source contains the polar `z`, organic source contains the exponential falloff, and neither imports Three.js.

### PR 5: Menu, keys, randomize, presets

- Files/components affected: src/menu.js, src/presets.js, src/params.js, src/main.js, test/presets.test.js
- Dependencies: PR 1, PR 3, PR 4
- Description: lil-gui title `Laboratory`, light on dark. **M** toggles. **1–5** select modes and rebind sliders. **S** saves. **R** randomizes only the current mode inside the plan ranges. Load and Delete use the selected preset. `localStorage` key `tripulator-2-presets`. Keys ignore text fields. Record button can be a disabled stub until PR 6. The Recording controller is a disabled string named `Recording` with value `Long High takes want the save dialog.` The panel width requirement is that string’s `scrollWidth <= clientWidth` (380px meets it on this machine). Quality options display Low/Medium/High and are not written by `presets.js`. Verification: `test/presets.test.js` round-trips a preset without a browser, and **R** is not wired to the recorder.

### PR 6: Three-bitrate MP4 record

- Files/components affected: src/record.js, src/menu.js, src/main.js, test/bitrate.test.js, test/record-loop.test.js, package.json, package-lock.json
- Dependencies: PR 5
- Description: Pin canvas-record 6.0.1. Dynamic import on first Record press. WebCodecs else wasm H.264. Never FFmpegEncoder. Bitrates 35, 55, and 90 Mbps passed as `encoderOptions.bitrate` (wasm `kbps` is bitrate/1000). `bitrateMode: "variable"`. `latencyMode: "quality"`. Probe `avc1.640034` then `avc1.640033`, `prefer-hardware` then `no-preference`, catching a throw per candidate. `initOnly`, render, await step, advance 1/60 from `simTime`. `recording` becomes true only when the loop is about to run. Stop during start sets `recordCancel` via `recordStarting` and does not enter the loop. A press while `recordStopping` returns without `recordCancel` and without another recorder. Do not call `recorder.stop()` before the first `step`; `Output.finalize` throws `Cannot finalize before starting`. An unstarted session uses `muxer.cancel` (`releaseUnstarted`). Check `recordCancel` before any in-browser fallback. A throw from that cancel does not skip the fallback. File stream when the save dialog exists, else in-memory download. `AbortError` does not fall back. Any other throw, or a resolved start with no `writableFileStream`, falls back once to in-browser download with `download: true` only when `recordCancel` is false. The real `stop()` is after the loop, once a `step` has called `muxer.start()`. Quality control is global and is not stored in presets. `duration: Infinity` and `frameRate: 60`. This PR wires the Record stub PR 5 left; it does not replace the menu. Verification: bitrate and record-loop tests pass. A stub that throws on the first probe candidate resolves to the next pair and does not reject. `src/record.js` contains `26000000` within 600 characters of `encoderOptionsFor`. The menu assertions read the PR 5 menu.

### PR 7: Start sequence and smoke

- Files/components affected: index.html, src/main.js, src/menu.js
- Dependencies: PR 2, PR 5, PR 6
- Description: Black overlay, “Press M for menu”, fade into Mode 1 in under four seconds. Listeners already active. Menu stays DOM. No idle fullscreen. No picture text inside the shader. `#file-help` is `display: none` unless `html[data-file]`, and then it covers the page with the `start_this_baby.bat` sentence. Favicon is `data:,`. Merge every parent (PR 2, PR 5, and PR 6), not only the first two, so the branch contains both the menu and the recorder. Then the full smoke list: build, no Three and no ffmpeg in the app bundle’s import graph, Node tests, five modes switch, preset round-trip, and a Chromium High take probed at 1920×1080 H.264 when a browser is available. If the probe cannot encode, record which fallback ran. `/execute-plan --no-graphite`. No `origin`. Do not fetch, reset, or push `origin`. A push failure must not cascade-skip. Stack base is local `Sprint-1`. Merge the stack tip back onto `Sprint-1` before calling the sprint done. Do not push.
