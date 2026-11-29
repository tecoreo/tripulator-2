# Tripulator-2 — Concept Brief

Status: locked 2026-11-29

## Problem / Opportunity

Tripulator-1 is a 3D fly-through lab. The picture wanted now is a full-screen neon shader instrument: dense, luminous, tunable, saveable, and recordable without compression stutter. The look has a proven recipe in shader-art practice (domain fold, inverse or power glow, cosine palette, polar rings). Tripulator-2 is the local instrument for it.

## Proposed MVP

A local browser laboratory at `d:\code\tripulator-2`. One 1920×1080 canvas. One fullscreen fragment shader per mode. No meshes and no flight camera.

It opens black. The words “Press M for menu” fade in, then fade out, and Mode 1 fades up. Keys work during that opening.

**M** shows or hides a high-contrast menu. **1–5** jump modes. The menu does not eat those keys except while a text field is focused.

Five modes, all from the same family, each visually distinct:

1. Nested expanding mandala. Domain fold, inverse glow, strong radial palette.
2. High-iteration fractal fold. More loops, absolute-value and axis-swap folds, power glow, harder contrast.
3. Kaleidoscopic radial. Angular symmetry, layered sine, a bright core.
4. Polar tunnel. `z = 1.0 / r`, dense rings and spokes moving toward the camera.
5. Organic hybrid. Domain fold, exponential falloff from the original UV, a flowing palette offset.

Every mode exposes Speed, Hue, Density, Glow, and Scale. **R** and a menu button randomize the current mode only.

**S** saves a preset of the current mode. The menu can load or delete saved presets for that mode. Presets stay in `localStorage`.

Recording uses canvas-record and WebCodecs, with a quality latency mode. Three levels: Low about 35 Mbps, Medium about 55 Mbps, High about 90 Mbps. The file is 1920×1080. The picture should not hitch or macroblock while the take is running.

Reuse from `d:\code\tripulator`: Vite, the menu shell, keyboard handling, canvas-record wiring, and the fixed 1920×1080 canvas. Leave the old 3D modes and their shaders behind. Do not take a Three.js dependency.

## Why this MVP

The value is a picture worth watching and recording: five different neon instruments. It is useful if each mode is obviously its own picture, the menu is readable, a saved preset comes back, and a High take plays at 1920×1080 without a compression stutter.

## Key Open Questions

- How many iterations the fractal mode can run at 1920×1080 on the target GPU.
- How long a High take can run before an in-memory MP4 uses too much RAM. A file stream is the mitigation when the browser allows it.

## Explicitly Rejected Ideas

- 3D meshes, free flight, and the five Tripulator-1 modes.
- A one-shader prototype.
- Audio, a timeline, a bloom post pass, or a shader text editor.
- Mobile layout and touch controls.
- Accounts, a backend, or cloud render.
- Pasting Shadertoy `mtyGWy`. Techniques only. The five modes are original variations.
- Preset files and preset sharing.

## Important Constraints or Context

- Fixed 1920×1080. Pure 2D fragment shaders.
- Menu text stays readable on bright neon.
- Recording quality is part of the MVP.
- Delivery repo is GitHub `tripulator-2`, after the lab works. This brief does not itself push.
