# Sprint-1 design prompt

Paste this whole file as the `/design` description.

## What to design

A design document for implementing Tripulator-2 Sprint-1. The product and the engineering choices are already locked. The document exists so `/execute-plan` can implement them without inventing a second architecture.

Workspace: `d:\code\tripulator-2`. Do not design this inside `d:\code\tripulator`.

Read first, and treat as binding:

- `docs/sprint-plan.md`
- `docs/concept-brief.md`
- `docs/Sprint-1-goal-prompt.md`

Do not expand scope. Do not add Three.js, audio, bloom, a timeline, a shader editor, FFmpeg, a second muxer, flight, mobile, preset files, or pasted Shadertoy source.

Write the design so an implementer can build it and a reviewer can reject deviations. Prefer the simplest pattern already named in the sprint plan.

## Self-critique before you freeze the doc

Attack the draft yourself. Write the answers into the doc, not into a side conversation.

- Where could Three.js or a scene graph return? Forbid the dependency. One WebGL2 context and a shader swap.
- Where could recording use `requestAnimationFrame`, encode before render, or set `latencyMode: "realtime"`? Force `start({ initOnly: true })`, `latencyMode: "quality"`, and render-then-`step()` with no await between them.
- Where could 90 Mbps collapse to canvas-record’s ~26 Mbps estimate? Force `encoderOptions.bitrate` of 35, 55, or 90 Mbps and show that the spread overwrites the estimate.
- Where could High 4.2 or Baseline be selected? Force `avc1.640034`, then `avc1.640033` only if the probe fails. 90 Mbps does not fit High 4.2.
- Where could `prefer-hardware` abort the take? Probe it, then retry `no-preference`. Chrome treats the hint as a requirement.
- Where could density recompile the shader or run an open loop? Force `for (i < MAX)` plus `break` on the integer uniform, with the plan’s caps.
- Where could one params object feed every mode? Force five uniform sets. Randomize and presets touch only the current mode.
- Where could **R** start a recording? **R** randomizes. Record is a menu button. The button is DOM. The encoder reads the canvas.
- Where could a long High take hold two copies of the file in RAM? Stream to the save dialog when it exists. In-memory download is the fallback, and the menu says long High takes want the dialog.
- Where could a “small abstraction” grow a mode base class or a shader preprocessor? Forbid both. One palette string concatenated into five shaders.
- Where could the intro be a sixth shader or block keyboard input? DOM/CSS, under four seconds, listeners already attached.
- What fails if `origin` does not exist? The stack base is local branch `Sprint-1`. Say that in the PR plan notes.

If a critique finds a real hole in the locked plan, name it under Open Questions and stop for the user. Do not invent a replacement architecture in the same sentence.

## Required design-doc sections

- Context and locked scope
- File map and who owns state (`params.js` for live uniforms, `presets.js` for `localStorage`)
- Live clock versus record clock
- How a mode shader is built and swapped
- Each mode: fold, glow, density cap, and what it does not do
- Menu, keys, and the start sequence
- Recording sequence, codec probe, bitrates, and the in-memory versus file-stream choice
- Build, `base: './'`, and `start_this_baby.bat`
- Key Decisions, each with a one-line rationale
- Risks and the mitigation already chosen
- Open Questions, empty unless a locked choice is actually blocked
- PR Plan, in the exact shape below

## PR Plan shape

`/execute-plan` parses `### PR N:` headings and these bullets. Use this DAG. Change it only if a dependency is mechanically wrong, and say why.

### PR 1: Scaffold the 1080p shader shell

- Files/components affected: package.json, package-lock.json, .npmrc, vite.config.js, index.html, src/main.js, src/gl.js, src/params.js, start_this_baby.bat
- Dependencies: None
- Description: Vite `base: './'`. One WebGL2 canvas at 1920×1080, pixel ratio 1, antialias, preserveDrawingBuffer. Black page. No Three.js. `params.js` holds five per-mode uniform sets at the plan defaults and a global quality of Medium. `npm run build` writes `dist/index.html`. The bat serves `dist/` and does not run Vite. Canvas clears to the first mode’s shader only after PR 2. Until then a black clear is enough. Verification: build exit 0, and app source does not import `three`.

### PR 2: Mandala and the shared palette

- Files/components affected: src/modes/mandala.js, src/gl.js, src/main.js
- Dependencies: PR 1
- Description: Shared cosine palette string. Mandala fragment uses `fract(uv * scale) - 0.5`, inverse glow, radial palette, max 6, default 4, break on density. One fullscreen triangle. Time advances on the live clock. No bloom. Verification: a served frame is not a flat clear, and the shader source contains the palette and the inverse glow.

### PR 3: Fractal and kaleidoscope

- Files/components affected: src/modes/fractal.js, src/modes/kaleido.js, src/main.js
- Dependencies: PR 2
- Description: Fractal uses abs/swap folds and `pow(0.01 / d, glow)`, max 12, default 8. Kaleidoscope uses an angular fold and layered sine, max 8, default 5. Same palette string. Same break-capped loop. **2** and **3** can switch once keys exist; until PR 5 a temporary key or a dev switch is acceptable only if PR 5 replaces it with the real menu. Verification: the two fragment sources differ in fold and glow, and neither exceeds its MAX.

### PR 4: Tunnel and organic

- Files/components affected: src/modes/tunnel.js, src/modes/organic.js, src/main.js
- Dependencies: PR 2
- Description: Tunnel uses `z = 1.0 / (r + 0.001)` and fract rings. Its density is ring frequency 2–24, default 8, not a fold count. Organic uses domain fold, `exp(-length(uv0))`, and a drifting palette phase, max 8, default 5. Verification: tunnel source contains the polar `z`, organic source contains the exponential falloff, and neither imports Three.js.

### PR 5: Menu, keys, randomize, presets

- Files/components affected: src/menu.js, src/presets.js, src/params.js, src/main.js, test/presets.test.js
- Dependencies: PR 1, PR 3, PR 4
- Description: lil-gui title `Laboratory`, light on dark. **M** toggles. **1–5** select modes and rebind sliders. **S** saves. **R** randomizes only the current mode inside the plan ranges. Load and Delete use the selected preset. `localStorage` key `tripulator-2-presets`. Keys ignore text fields. Record button can be a disabled stub until PR 6. Verification: `test/presets.test.js` round-trips a preset without a browser, and **R** is not wired to the recorder.

### PR 6: Three-bitrate MP4 record

- Files/components affected: src/record.js, src/menu.js, src/main.js, test/bitrate.test.js, test/record-loop.test.js, package.json
- Dependencies: PR 1
- Description: Pin canvas-record 6.0.1. Dynamic import on first Record press. WebCodecs else wasm H.264. Never FFmpegEncoder. Bitrates 35, 55, and 90 Mbps passed as `encoderOptions.bitrate` (wasm `kbps` is bitrate/1000). `bitrateMode: "variable"`. `latencyMode: "quality"`. Probe `avc1.640034` then `avc1.640033`, `prefer-hardware` then `no-preference`. `initOnly`, render, await step, advance 1/60. Busy flag on stop. File stream when the save dialog exists, else in-memory download. Quality control is global and is not stored in presets. Verification: bitrate and record-loop tests pass, and a comment or log path makes a silent 26 Mbps take fail review.

### PR 7: Start sequence and smoke

- Files/components affected: index.html, src/main.js, src/menu.js
- Dependencies: PR 2, PR 5, PR 6
- Description: Black overlay, “Press M for menu”, fade into Mode 1 in under four seconds. Listeners already active. Menu stays DOM. No idle fullscreen. No picture text inside the shader. Then the full smoke list: build, no Three and no ffmpeg in the app bundle’s import graph, Node tests, five modes switch, preset round-trip, and a Chromium High take probed at 1920×1080 H.264 when a browser is available. If the probe cannot encode, record which fallback ran. `/execute-plan --no-graphite`. No `origin`. Stack base is local `Sprint-1`. Merge the stack tip back onto `Sprint-1` before calling the sprint done. Do not push.

## What not to ask the user

Do not ask about Three.js, the bundler, the menu library, the recording library, the three bitrates, the codec family, the five mode techniques, or preset storage. Those are locked. Ask only if a critique shows a locked choice cannot be implemented as written.
