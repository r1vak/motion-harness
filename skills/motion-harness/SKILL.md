---
name: motion-harness
description: Deterministic time harness, 4-phase storyboard, 3x3 visual critique loop, and scoped domain specs for studio-grade coded motion in Remotion, GSAP 3.13+, Three.js, headless Blender bpy, and GLSL shaders. Use whenever building, debugging, or exporting coded animations or 3D product videos.
license: MIT
---

# Motion Harness (`r1vak/motion-harness`)

Pair deterministic time (`window.renderAt(t)`) with a 3x3 visual critique loop so motion code never runs blind against wall-clock timers or misses framing/typography bugs.

## Bundled Files (Self-Contained Skill)

- `references/` — [CORE_MOTION.md](references/CORE_MOTION.md) + 4 scoped domain specs
- `scripts/` — `contact_sheet.mjs`, `export_frames.mjs`, `stitch_sheet.mjs`, `chrome.mjs`, `blender_contact_sheet.py`, `encode_x_mp4.sh`
- `assets/template.html` — `1080x1350` deterministic Canvas 2D starter scene

## How to Load Rules (Strict Modular Scoping)

1. **Always read first:** [references/CORE_MOTION.md](references/CORE_MOTION.md)
2. **Load ONLY ONE domain module matching the active renderer** so rules never bleed across stacks:
   - **Remotion / GSAP / DOM / SVG / Canvas 2D:** [references/motion-2d.md](references/motion-2d.md)
   - **Three.js / WebGL scenes:** [references/threejs.md](references/threejs.md)
   - **Headless Blender Python (`bpy`) & `.blend` rigs:** [references/blender-bpy.md](references/blender-bpy.md)
   - **Custom GLSL / SDF shaders:** [references/glsl.md](references/glsl.md)

## Required Workflow

1. **Pre-code 4-phase storyboard:** Before writing animation code, declare Act I (`0.00 -> 0.15` instant hook visible at `t = 0.0`), Act II (`0.15 -> 0.60` primary build/transform), Act III (`0.60 -> 0.85` hero hold), and Act IV (`0.85 -> 1.00` clean resolve or seamless loop).
2. **Deterministic time contract:** Expose `window.renderAt(t)` for normalized `t` in `[0, 1]`, await `document.fonts.ready`, render `t = 0`, and set `window.__SCENE_READY__ = true`. Use a seeded PRNG (`mulberry32`) and normalized `phase(t, start, end)` helpers—never `requestAnimationFrame` delta increments or `Math.random()`.
3. **3x3 visual critique gate (2–3 passes):** Always match `--width`/`--height` to the scene's logical dimensions (e.g. `1080x1350` for `assets/template.html`, `1920x1080` for 16:9 widescreen).
   - **Standalone skill install** (ensure `npm install -D playwright` in your project; local Chrome/Chromium is auto-detected, or set `CHROME_PATH` / `--chrome`):
     - Browser: `node <skill-dir>/scripts/contact_sheet.mjs <scene.html> --width 1920 --height 1080 --out contact_sheet.png`
     - Blender 5.0+: `blender --background --factory-startup --python-exit-code 1 --python <skill-dir>/scripts/blender_contact_sheet.py -- <scene.py> sheet_cinema.png 640 360`
   - **Full repo clone:**
     - Browser: `npm run sheet -- <scene.html> --width 1920 --height 1080 --out contact_sheet.png`
     - Blender 5.0+: `blender --background --factory-startup --python-exit-code 1 --python harness/blender_contact_sheet.py -- <scene.py> sheet_cinema.png 640 360`
   - Inspect all 9 frames for dead `t = 0` intros, clipped margins/descenders, text shimmer on holds, blown-out highlights, or flat contrast. Patch and re-check before full render.
4. **2x supersampled X-safe MP4 export:**
   - Capture frames at `--dpr 2` (`node <skill-dir>/scripts/export_frames.mjs <scene.html> --out-dir frames --fps 60 --duration 8.5 --width 1920 --height 1080 --dpr 2`, adding `--loop` for seamless Act IV loops) or `npx remotion render ... --scale=2`.
   - Encode with `bash <skill-dir>/scripts/encode_x_mp4.sh frames output_x.mp4 60 "scale=1920:1080:flags=lanczos:out_color_matrix=bt709"` (or `bash harness/encode_x_mp4.sh ...` in repo mode). Always keep `:out_color_matrix=bt709,format=yuv420p` before `setparams` so RGB->YUV conversion uses BT.709 coefficients rather than BT.601.
