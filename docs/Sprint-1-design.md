# Tripulator-2 Sprint-1 — implementation design

Status: accepted for `/execute-plan`. Binding inputs are `docs/sprint-plan.md`, `docs/concept-brief.md`, and `docs/Sprint-1-goal-prompt.md`. Stack base is local branch `Sprint-1`. There is no `origin`. Do not push. Do not write `.sprint/remote.json`.

## Context and locked scope

Local static lab. One WebGL2 canvas at 1920×1080, pixel ratio 1. Five single-pass fragment shaders. No Three.js, flight, bloom, audio, timeline, mobile, FFmpeg, or pasted Shadertoy `mtyGWy`.

## File map and state

`params.js` owns the live uniforms: five look objects plus global `quality`. `presets.js` owns the `localStorage` key `tripulator-2-presets`. Modes export fragment strings. `gl.js` compiles and draws. `menu.js` is lil-gui. `record.js` is the encoder contract and the record-loop helper. `main.js` wires keys, the intro, and recording.

## Clocks

Live time follows `requestAnimationFrame`, delta clamped to 50 ms. Record time starts at 0 and advances by 1/60 only after `await recorder.step()`.

## Shaders

One palette string is concatenated into each fragment. Folded modes use `for (float i = 0.0; i < MAX_I; i++) { if (i >= uDensity) break; }`. Caps: mandala 6, fractal 12, kaleidoscope 8, organic 8. Tunnel density is ring frequency 2–24, not a fold cap.

## Menu, keys, intro

**M** toggles `Laboratory`. **1–5** switch modes. **S** saves. **R** randomizes the current mode only. Record is a button. Quality is Low / Medium / High and is not stored in presets. Intro is DOM/CSS under four seconds. A `file:` open shows `start_this_baby.bat`.

## Recording

canvas-record 6.0.1, dynamic import. `WebCodecsEncoder` or `H264MP4Encoder`. `encoderOptions.bitrate` is 35000000, 55000000, or 90000000. `bitrateMode` `"variable"`. `latencyMode` `"quality"`. Probe `avc1.640034` then `avc1.640033`, and `prefer-hardware` then `no-preference`. Wasm uses `kbps: bitrate / 1000`. `start({ initOnly: true })`. Render, then `await step()`, then advance. Busy flag before stop returns. File stream when `showSaveFilePicker` exists; otherwise in-memory download. The menu says long High takes want the save dialog.

## Build

Vite `base: './'`. `.npmrc` `engine-strict=false`. The bat serves `dist/` with Python and does not run Vite. Node is not upgraded.

## Key Decisions

- No Three.js — a raw WebGL2 pass cannot repeat the old sRGB clear-color bug.
- Explicit bitrate override — the library estimate is about 26 Mbps.
- High profile level 5.2 — 90 Mbps does not fit level 4.2.
- Hardware is a probe — Chrome treats `prefer-hardware` as mandatory.
- Capped loops — an open uniform loop can stall a full-HD frame.
- Per-mode looks — randomize and presets must not smear modes together.
- **R** randomizes — record is a button so the two actions cannot collide.

## Risks

- Fractal density 12 may miss frames. Lower the default, not the resolution.
- A rejected hardware config falls through to `no-preference`, never to the 26 Mbps estimate.
- In-memory High takes are large. The menu points at the save dialog.

## Open Questions

None. Locked choices are implementable as written.

## PR Plan

### PR 1: Scaffold the 1080p shader shell

- Files/components affected: package.json, .npmrc, vite.config.js, index.html, src/main.js, src/gl.js, src/params.js, start_this_baby.bat
- Dependencies: None
- Description: Vite `base: './'`. One WebGL2 canvas at 1920×1080, pixel ratio 1. Black page. No Three.js. `params.js` holds five per-mode looks and global quality Medium. Build writes `dist/index.html`. The bat serves `dist/` and does not run Vite. Verification: build exit 0, app source does not import `three`.

### PR 2: Mandala and the shared palette

- Files/components affected: src/modes/mandala.js, src/gl.js, src/main.js, src/palette.js
- Dependencies: PR 1
- Description: Shared cosine palette. Mandala uses `fract(uv * scale) - 0.5`, inverse glow, max 6, default 4. One fullscreen triangle. Verification: shader source contains the palette and `0.02 / d`.

### PR 3: Fractal and kaleidoscope

- Files/components affected: src/modes/fractal.js, src/modes/kaleido.js, src/main.js
- Dependencies: PR 2
- Description: Fractal uses abs/swap and `pow(0.01 / d, glow)`, max 12, default 8. Kaleidoscope uses an angular fold, max 8, default 5. Verification: the two sources differ and neither exceeds its MAX.

### PR 4: Tunnel and organic

- Files/components affected: src/modes/tunnel.js, src/modes/organic.js, src/main.js
- Dependencies: PR 2
- Description: Tunnel uses `z = 1.0 / (r + 0.001)`. Density is ring frequency. Organic uses `exp(-length(uv0))`, max 8, default 5. Verification: those expressions are in the shipped sources.

### PR 5: Menu, keys, randomize, presets

- Files/components affected: src/menu.js, src/presets.js, src/params.js, src/main.js, test/presets.test.js
- Dependencies: PR 1, PR 3, PR 4
- Description: lil-gui title `Laboratory`. **M**, **1–5**, **S**, **R**. **R** is not the recorder. Presets under `tripulator-2-presets`. Verification: preset test round-trips without a browser.

### PR 6: Three-bitrate MP4 record

- Files/components affected: src/record.js, src/menu.js, src/main.js, test/bitrate.test.js, test/record-loop.test.js, package.json
- Dependencies: PR 1
- Description: canvas-record 6.0.1. Bitrates 35, 55, 90 Mbps. `latencyMode: "quality"`. Codec probe and hardware probe as specified. `initOnly`, render, await step, 1/60. Busy flag on stop. Verification: bitrate and record-loop tests pass.

### PR 7: Start sequence and smoke

- Files/components affected: index.html, src/main.js, src/menu.js
- Dependencies: PR 2, PR 5, PR 6
- Description: Intro under four seconds. `file:` shows `start_this_baby.bat`. No idle fullscreen. `/execute-plan --no-graphite`. No origin. Merge the stack tip onto `Sprint-1`. Do not push. Verification: build, Node tests, five modes, and a High take at 1920×1080 when WebCodecs can run.

## Self-critique

The record loop’s only await is `await step()` after render. `prefer-hardware` cannot be the only attempt. Density cannot be the GLSL loop bound. The menu is not drawn into the framebuffer. The intro does not install listeners late. No mode class is required.
