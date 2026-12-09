---
name: motion-harness
description: Deterministic time harness, 4-phase storyboard, 3x3 visual critique loop, and scoped domain specs for studio-grade coded motion in Remotion, GSAP 3.13+, Three.js, headless Blender bpy, and GLSL shaders. Use whenever building, debugging, or exporting coded animations or 3D product videos.
license: MIT
---

# Motion Harness (`r1vak/motion-harness`)

Pair deterministic time (`window.renderAt(t)`) with a 3x3 visual critique loop so motion code never runs blind against wall-clock timers or misses framing/typography bugs.

## How to Load Rules (Strict Modular Scoping)

1. **Always read first:** [references/CORE_MOTION.md](references/CORE_MOTION.md)
2. **Load ONLY ONE domain module matching the active renderer** so rules never bleed across stacks:
   - **Remotion / GSAP / DOM / SVG / Canvas 2D:** [references/motion-2d.md](references/motion-2d.md)
   - **Three.js / WebGL scenes:** [references/threejs.md](references/threejs.md)
   - **Headless Blender Python (`bpy`) & `.blend` rigs:** [references/blender-bpy.md](references/blender-bpy.md)
   - **Custom GLSL / SDF shaders:** [references/glsl.md](references/glsl.md)

## Required Workflow

1. **Pre-code 4-phase storyboard:** Before writing animation code, declare Act I (`0.00 -> 0.15` instant hook visible at `t = 0.0`), Act II (`0.15 -> 0.60` primary build/transform), Act III (`0.60 -> 0.85` hero hold), and Act IV (`0.85 -> 1.00` clean resolve or seamless loop).
2. **Deterministic time contract:** Expose `window.renderAt(t)` for normalized `t` in `[0, 1]` using a seeded PRNG (`mulberry32`) and normalized `phase(t, start, end)` helpers. Never drive state with `requestAnimationFrame` delta increments or `Math.random()`.
3. **3x3 visual critique gate (2-3 passes):** Capture a 9-frame contact sheet (`npm run sheet -- <scene-url> --width 1920 --height 1080` for browser scenes, or `blender --background --factory-startup --python-exit-code 1 --python harness/blender_contact_sheet.py -- <script.py>`) and inspect all 9 frames for dead `t = 0` intros, clipped descenders or margins, text shimmer from slow continuous scale/3D drift, blown-out highlights, or flat contrast. Patch and re-check before full render.
4. **2x supersampled X-safe MP4 export:** Capture at `--dpr 2` (`export_frames.mjs`) or `--scale=2` (`npx remotion render`), then downscale with Lanczos and explicit `bt709` color tags (`scale=1920:1080:flags=lanczos,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709`).
