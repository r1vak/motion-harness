# CORE_MOTION.md — Universal Motion Harness & Taste Rules

Load this core spec in every coded animation session. Pair it with **only one** domain spec (`motion-2d.md`, `threejs.md`, `blender-bpy.md`, or `glsl.md`) for the task at hand so rules do not bleed across renderers.

## 1. Deterministic Time Contract (Mandatory)
- Expose `window.renderAt(t)` where `t` is normalized progress in `[0, 1]`.
- Set `window.__SCENE_READY__ = false` while async assets/fonts load, await `document.fonts.ready`, render `t = 0`, then set `window.__SCENE_READY__ = true`.
- NEVER drive state with `requestAnimationFrame` delta increments (`x += 0.01`, `clock.getDelta()`) or `Math.random()`.
- Use a deterministic seeded PRNG (`mulberry32`) for any particle, noise seed, or jitter.
- Outside `?export=1`, the preview loop calls `window.renderAt(t)` so playback is identical on 60Hz, 120Hz, and offline capture.

## 2. Logical Viewport & Safe Zones
- Lock logical coordinates to **`1080x1350` (4:5)** or **`1080x1440` (3:4)** for vertical feed video, or explicit `1920x1080` for widescreen web. Match `--width`/`--height` to the scene stage, and scale previews with CSS `transform`—never reflow geometry to `window.innerWidth`.
- Keep critical typography, labels, and focal points inside an **8% margin** (`>= 86px` on 1080px width) and avoid the bottom 12% if player controls may overlap.

## 3. Pre-Code 4-Phase Storyboard
Before writing animation code, declare a 4-phase timeline covering `t = 0.0 -> 1.0`:
1. **Act I — Instant Hook (`0.00 -> 0.15`):** Subject and focal point MUST be visible and legible at `t = 0.0`. No fade-in from pure black.
2. **Act II — Build / Transform (`0.15 -> 0.60`):** Primary motion, state shift, or camera move with clear focal hierarchy.
3. **Act III — Hero Hold (`0.60 -> 0.85`):** Let the peak state breathe (`~15–25%` settle) so viewers can actually read numbers/UI.
4. **Act IV — Resolve / Seamless Loop (`0.85 -> 1.00`):** Either land cleanly on the end state or return smoothly to `t = 0.0`.

Use a normalized phase helper: `clamp((t - start) / (end - start), 0, 1)`.

## 4. Hard Banlist (Zero AI Slop)
- NO `Math.sin(t)` screensaver bobbing with no narrative beats.
- NO simultaneous starts where every element moves at once with identical duration and easing.
- NO unmotivated purple-blue neon glow gradients on pure `#000000` backgrounds.
- NO generic `ease-in-out` or CSS `ease` on hero entrances.
- NO heavy full-frame film grain if targeting H.264 social video (macroblocks under compression—use subtle dithering instead).

## 5. Visual Critique Loop (Never One-Shot)
- Never treat the first render as final.
- Wait for `document.fonts.ready` and `window.__SCENE_READY__ !== false`, then capture a 3x3 contact sheet (`t = 0.00` to `1.00`): `npm run sheet -- <scene.html> --width <W> --height <H>` (full repo) or `node <skill-dir>/scripts/contact_sheet.mjs <scene.html> --width <W> --height <H>` (standalone skill).
- Inspect all 9 frames for: dead/empty `t = 0`, clipped edges/descenders, glyph shimmer on holds, flat contrast, or awkward overlap. Patch and re-check for 2–3 iterations.
