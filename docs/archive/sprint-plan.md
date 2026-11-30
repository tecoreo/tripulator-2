# Tripulator-2 Sprint-1 — hardened plan

Status: locked 2026-11-29. This is the binding implementation plan. The concept brief is the product. If they disagree, this plan wins on engineering choices and the brief wins on what the picture is.

## Stack

- New repo `d:\code\tripulator-2`, branch `Sprint-1`.
- Vite, `base: './'`. Static `dist/`. `start_this_baby.bat` serves `dist/` with Python. It does not run Vite.
- lil-gui. canvas-record `6.0.1` exact. `.npmrc` has `engine-strict=false`. Node stays on 22.
- One WebGL2 canvas. No Three.js. No FFmpeg. No `@ffmpeg`.
- Drawing buffer 1920×1080, pixel ratio 1, CSS fills the window. `preserveDrawingBuffer: true` if the context needs it for capture. Antialias on.

## Picture

Five single-pass fragment shaders. One shared palette string, concatenated into each shader. No mode class. No preprocessor. No second pass.

UV is `(fragCoord * 2.0 - resolution) / resolution.y`. Palette is `a + b * cos(6.28318 * (c * t + d))` with `a = b = 0.5`, `c = 1`, and `d` shifted by hue.

| Mode | Key | What changes |
| --- | --- | --- |
| Mandala | 1 | `fract(uv * scale) - 0.5`, inverse glow `0.02 / d`, radial palette. Default density 4, max 6. |
| Fractal | 2 | More loops, `abs` and axis swap, `pow(0.01 / d, glow)`. Default density 8, max 12. |
| Kaleidoscope | 3 | Angular fold, layered sine, bright core. Default density 5, max 8. |
| Tunnel | 4 | `z = 1.0 / (r + 0.001)`, `fract` rings and spokes. Density is ring frequency, default 8, range 2–24. |
| Organic | 5 | Domain fold, `exp(-length(uv0))` falloff, palette phase drift. Default density 5, max 8. |

Loop shape for folded modes: `for (i = 0; i < MAX; i++) { if (i >= density) break; ... }`. MAX is the mode cap. Density is an integer uniform. Do not recompile to change it.

Each mode owns speed, hue, density, glow, and scale. Defaults should already look dense. Slider ranges: speed 0.15–1.2, hue 0–1, glow 0.6–1.8, scale 1.2–2.2 (tunnel scale 0.5–2). Randomize stays inside those ranges and only touches the current mode.

## Menu and keys

lil-gui, light text on a dark panel. Title `Laboratory`.

- **M** shows or hides the menu. Nothing else hides it.
- **1–5** jump modes. The panel rebinds to that mode’s five values.
- **S** saves a preset of the current mode.
- **R** randomizes the current mode. **R** does not record.
- Record is a menu button. Quality is a global control: Low `35_000_000`, Medium `55_000_000`, High `90_000_000`.
- Keys ignore `input` and `textarea` targets. Capture phase, ignore repeats except where a hold is meaningful (it is not).

Presets live in one `localStorage` key, `tripulator-2-presets`. Shape: per-mode list of `{ name, speed, hue, density, glow, scale }`. Load and Delete use the selected row. Presets do not store record quality.

## Start sequence

DOM and CSS, not a sixth shader. Black, then “Press M for menu”, then fade into Mode 1. The whole intro is under four seconds. Listeners are attached before the fade. The WebGL canvas can be drawing Mode 1 underneath at opacity 0.

## Recording

Dynamic-import canvas-record on the first record press.

- `WebCodecsEncoder` when `VideoEncoder` exists, else `H264MP4Encoder`. Never `FFmpegEncoder`.
- `start({ initOnly: true })`. Loop: render, `await recorder.step()`, advance shader time by 1/60. No `requestAnimationFrame` in that loop. No other await between render and step.
- `encoderOptions.bitrate` is the selected rate. That override matters: canvas-record’s own 1080p60 estimate is about 26 Mbps and is applied before `encoderOptions` is spread.
- `bitrateMode: "variable"`. `latencyMode: "quality"`. Do not use `realtime` (Chrome may drop frames).
- Codec `avc1.640034` (High 5.2). If `VideoEncoder.isConfigSupported` fails, try `avc1.640033` (High 5.1), then `hardwareAcceleration: "no-preference"`. Try `prefer-hardware` first. Chrome treats that hint as a requirement, so a failed probe must fall through. Never silently keep the 26 Mbps estimate.
- Wasm path passes `kbps` as bitrate/1000. It is the degraded path. Chromium is the quality target.
- If the browser can open a save dialog, stream the file and leave `fastStart` off. Otherwise download in memory. In-memory High takes are short-lived: 90 Mbps is about 675 MB per minute before the fast-start copy.
- Record the drawing buffer only. The menu is DOM and must not be copied into the canvas.
- A second record press while a stop is in flight must not start another recorder. Mark busy before returning from stop.
- Live clock is `requestAnimationFrame`. Record clock is 1/60. Do not mix them.

## Tests

Node tests, no GPU:

- Bitrate table is 35, 55, and 90 Mbps.
- Preset parse/save keeps per-mode arrays and the five fields.
- Record-loop helper renders, then steps, then advances 1/60, and does not call `requestAnimationFrame`.

Manual: each mode is a different picture, **M** toggles, **1–5** switch, save/load/delete, **R** randomizes, a High take is 1920×1080 H.264.

## Rejected

Three.js, flight, idle fullscreen, bloom, audio, timeline, shader editor, mode base class, shader preprocessor, pasted `mtyGWy`, FFmpeg, a preset server, one shared slider set, an uncapped iteration loop, upgrading Node, committing the Tripulator-1 reference video.

## Risks

- Fractal at 12 iterations may miss frames. Lower that default, not the resolution.
- Hardware may reject 90 Mbps. The probe falls back. Do not keep 26 Mbps by accident.
- In-memory High takes can exhaust RAM without a file picker. Say so in the menu.
- Quality encoding can be slower than realtime. The file is still 60 fps because the clock waits on `step()`.
