# Sprint-1 goal prompt

Paste this whole file as the `/goal` objective.

## Objective

Ship Tripulator-2 on local branch `Sprint-1` as a 1920×1080 fragment-shader laboratory that matches `docs/sprint-plan.md` and `docs/concept-brief.md`. Done means `npm run build` writes `dist/index.html`, `start_this_baby.bat` can serve that folder, the Node tests pass, and the five modes are visibly different. Do not push. There is no `.sprint/remote.json`.

Workspace is `d:\code\tripulator-2`. Do not implement this goal inside `d:\code\tripulator`. Do not import Three.js. Do not copy the old 3D modes.

Read and follow, in this order:

- `docs/sprint-plan.md` (binding engineering plan)
- `docs/concept-brief.md` (locked product)
- `docs/Sprint-1-design-prompt.md` (how the design doc must be shaped)

Do not reopen rejected scope.

## How this goal is allowed to run

Implementation goes through a design document, then `/execute-plan`. Do not hand-build the app in the goal loop before that design exists.

1. If no design doc with a parseable `## PR Plan` exists yet, stop coding and ask the user to run `/design` on `docs/Sprint-1-design-prompt.md`.
2. After the user accepts the design, implementation is `/execute-plan` on that design doc with `--no-graphite`.
3. `/execute-plan` leaves work on `execute-plan/...` branches and tries `git fetch origin main`. This repo has no `origin` until someone creates it later. The stack base is local `Sprint-1`. If the skill errors on `origin/main`, use local `Sprint-1` as the base and do not invent a GitHub remote.
4. When the stack tip exists, merge or cherry-pick it onto `Sprint-1` and check out `Sprint-1`. The goal is not done while the lab only exists on a stack branch.
5. Then run the smoke checks from `Sprint-1` and keep the evidence.

Ask the user only if a locked choice cannot be implemented as written. Every other choice is already locked.

## Locked product

Local static lab. No backend. No Three.js. No audio. No timeline. No bloom or second pass. No mobile. No FFmpeg encoder. No pasted Shadertoy `mtyGWy` source. Techniques only.

One WebGL2 canvas, pixel ratio 1, 1920×1080 drawing buffer, CSS-scaled. Five fragment shaders:

1. Mandala. `fract` fold, inverse glow, radial palette. Density default 4, max 6.
2. Fractal. Abs and axis-swap folds, power glow. Density default 8, max 12.
3. Kaleidoscope. Angular symmetry, layered sine, bright core. Density default 5, max 8.
4. Tunnel. `z = 1.0 / (r + 0.001)` rings and spokes. Density is ring frequency, default 8, range 2–24.
5. Organic. Domain fold, exponential falloff, drifting palette. Density default 5, max 8.

Folded modes loop `for (i = 0; i < MAX; i++)` and break when `i >= density`. Palette is the cosine palette with hue added to `d`. Uniforms per mode: speed, hue, density, glow, scale. Randomize stays inside the plan’s ranges and only changes the current mode.

**M** toggles lil-gui. Light text, dark panel, title `Laboratory`. **1–5** switch modes and rebind the sliders. **S** saves a preset. **R** randomizes. **R** does not record. Record is a menu button. Quality is global: 35, 55, and 90 Mbps. Presets are per mode in `localStorage` key `tripulator-2-presets` and store only the five uniforms.

Start sequence is DOM/CSS, under four seconds: black, “Press M for menu”, fade into Mode 1. Keys work from the first frame. The menu does not auto-hide. No idle fullscreen.

Recording: dynamic import on first press. canvas-record 6.0.1. `WebCodecsEncoder` if `VideoEncoder` exists, else `H264MP4Encoder`. Never `FFmpegEncoder`. `start({ initOnly: true })`. Render, then `await step()`, then advance time 1/60. No `requestAnimationFrame` in that loop. Pass `bitrate` in `encoderOptions` (the library estimate is ~26 Mbps and must lose). `bitrateMode: "variable"`. `latencyMode: "quality"`. Codec `avc1.640034`, then `avc1.640033` if the probe fails. Try `prefer-hardware`, then `no-preference`. Stream to a file when the save dialog exists; otherwise in-memory download. Wasm `kbps` is bitrate/1000. Stop must set a busy flag before returning so a second press cannot start another recorder. Record the canvas, not the DOM menu.

Node 22. `engine-strict=false`. Do not upgrade Node. Do not commit large videos.

## File map

```
index.html
start_this_baby.bat
vite.config.js
package.json
.npmrc
src/main.js
src/params.js
src/menu.js
src/presets.js
src/record.js
src/gl.js
src/modes/mandala.js
src/modes/fractal.js
src/modes/kaleido.js
src/modes/tunnel.js
src/modes/organic.js
test/bitrate.test.js
test/presets.test.js
test/record-loop.test.js
```

Shaders are strings. The palette string may live in one module and be concatenated. That is the only sharing. No mode base class.

## Assumptions you must challenge before coding them

Surface these, then use the locked answer unless a smoke test disproves it.

- Three.js for a fullscreen quad. Locked answer: no. One WebGL2 program swap.
- `prefer-hardware` with no fallback. Locked answer: Chrome treats it as required. Probe, then `no-preference`.
- Library default bitrate. Locked answer: override with 35, 55, or 90 Mbps.
- `latencyMode: "realtime"`. Locked answer: `quality`, and the record loop waits on `step()`.
- Uncapped `for` loop on a uniform. Locked answer: fixed MAX and break.
- **R** records. Locked answer: **R** randomizes. Record is a button.
- One slider set for every mode. Locked answer: per-mode values.
- Pasting `mtyGWy`. Locked answer: no.

## Smoke checks

From `Sprint-1`:

1. `npm test` exits 0.
2. `npm run build` exits 0 and writes `dist/index.html`.
3. `dist/` has no `ffmpeg-core` and no `three` package import in app source.
4. Node tests prove the bitrate table, the preset shape, and render-then-step order.
5. Served page: Mode 1 is visible after the intro, **M** toggles a readable menu, **1–5** show five different pictures, **S** / Load / Delete round-trip, **R** changes the current mode only.
6. A Chromium High take, a few seconds, probes as 1920×1080 H.264. If WebCodecs cannot configure, the log says which fallback ran. A silent 26 Mbps file is a failure.

## Out of scope

Pushing, `.sprint/remote.json`, Three.js, flight, bloom, audio, timeline, mobile, FFmpeg, shader editor, preset files, the Tripulator-1 video masters.
