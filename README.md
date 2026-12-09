# motion-harness

Deterministic time contract (`window.renderAt(t)`), 3x3 visual critique loop, and scoped domain specs for building studio-grade coded motion in **Remotion 4**, **GSAP 3.13+**, **Three.js**, **headless Blender 5.2 (`bpy`)**, and **GLSL shaders**.

[![License: MIT](https://img.shields.io/badge/License-MIT-0F172A.svg)](LICENSE)
[![Remotion 4](https://img.shields.io/badge/Remotion-4.0-38BDF8.svg)](remotion-studio/)
[![GSAP 3.13+](https://img.shields.io/badge/GSAP-3.13%2B-0F766E.svg)](demos/scene_1b_apple_editorial.html)
[![Blender 5.2](https://img.shields.io/badge/Blender-5.2_LTS-E8471B.svg)](blender/scene_2a_hardware_device.py)
[![Follow @r1vak](https://img.shields.io/badge/X-@r1vak-141413.svg)](https://x.com/r1vak)

![Three-Engine Studio Showcase](assets/cover_5x2.png)

## Why a Harness Beats "Better Prompts"

Asking an LLM to *"make a smooth, modern animation"* fails for three engineering reasons:

1. **Blind generation:** The model picks camera coordinates, font sizes, and timings without ever seeing a rendered frame.
2. **Non-deterministic time:** `requestAnimationFrame` delta increments and `Math.random()` break scrubbing, VLM frame inspection, and clean 60fps MP4 capture.
3. **Cross-domain rule bloat:** Stuffing 2D choreography, Three.js lighting, Blender Python, and GLSL math into one monolithic rules file causes instructions to bleed across renderers.

This repo separates the **deterministic harness** (`harness/`), a **34-line core taste spec** (`specs/CORE_MOTION.md`), **4 scoped domain specs** (`specs/motion-2d.md`, `specs/threejs.md`, `specs/blender-bpy.md`, `specs/glsl.md`), and a standalone installable agent skill (`skills/motion-harness/`).

---

## Install as an Agent Skill (`npx skills add`)

Install `motion-harness` directly into Gemini / Antigravity, Claude Code, Cursor, or Codex without cloning the full repo:

```bash
npx skills add r1vak/motion-harness
```

### Copy-Paste Kickoff & 3x3 Critique Prompt

```text
Read specs/CORE_MOTION.md and ONLY specs/motion-2d.md (swap for threejs.md, blender-bpy.md, or glsl.md when needed).
1. Propose a 4-phase storyboard (t = 0.0 -> 1.0) and wait for approval before writing scene code.
2. Expose window.renderAt(t) cleanly with zero requestAnimationFrame delta drift or Math.random().
3. Run `npm run sheet -- <scene.html> --width 1920 --height 1080`, inspect all 9 frames for blank t=0,
   clipped descenders or safe zones, glyph shimmer on holds, and flat contrast, then patch for 2-3 rounds.
4. Report every layout/timing change you made and attach the final verified 3x3 contact sheet.
```

---

## The 3x3 Visual Critique Loop

![3x3 Contact Sheet Visual Critique Loop](assets/contact_sheet_loop.png)

What the 3x3 critique loop caught across our three showcase builds:
- **Vektor (`remotion-studio/`):** Caught glyph shimmer caused by a slow continuous `scale()` and 3D `perspective()` drift on held text, plus a mid-word `wipe` cut between Scene 02 and Scene 03.
- **Solis (`demos/scene_1b_apple_editorial.html`):** Caught lowercase `g` and `p` descender clipping inside `SplitText` masks and subpixel card text jitter during slow tilt holds.
- **R1-01 Hardware (`blender/r1_01_cinema.blend`):** Caught an overlapping USB-C port seam, hidden fluted plinth framing, and overly tight OLED crop in 12 seconds (`640x360`) instead of burning ~8.5 minutes on bad HD frames.

---

## Repository Layout

```text
motion-harness/
├── skills/motion-harness/     # Standalone npx skills bundle (SKILL.md + references/)
├── specs/                     # 34-line CORE_MOTION.md + 4 scoped domain modules
├── harness/                   # Deterministic template, Playwright 3x3 sheet, 2x SSAA exporter, bt709 FFmpeg
├── remotion-studio/           # Vektor Global Edge Deploy (Remotion 4, 60fps, <TransitionSeries>)
├── demos/                     # Solis Borderless Treasury (GSAP 3.13+ SplitText + DrawSVGPlugin, 60fps)
├── blender/                   # R1-01 5-Camera Cinema (r1_01_cinema.blend + bpy + 255-frame OLED sequence)
└── assets/                    # 5:2 showcase cover & Pass 1 -> Verified 3x3 comparison plate
```

---

## Quick Start

### 1. Browser / GSAP 3.13+ (`demos/scene_1b_apple_editorial.html`)

```bash
npm install
npx playwright install chromium

# Capture a 3x3 contact sheet across t = 0.0 -> 1.0 for visual critique
npm run sheet -- demos/scene_1b_apple_editorial.html --width 1920 --height 1080 --out contact_sheet.png

# Export deterministic 60fps frames (--dpr 2 for 2x supersampling) & encode X-safe bt709 MP4
npm run export -- demos/scene_1b_apple_editorial.html --out-dir frames_gsap --fps 60 --duration 8.5 --width 1920 --height 1080 --dpr 2
bash harness/encode_x_mp4.sh frames_gsap output_gsap_x.mp4 60 "scale=1920:1080:flags=lanczos"
```

> **Using local Chrome without downloading Playwright's Chromium:**
> Install with `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install`, then pass `--chrome "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"` (or set `CHROME_PATH`).

### 2. Remotion 4 Multi-Scene Montage (`remotion-studio/`)

```bash
cd remotion-studio
npm install
npx remotion studio          # Interactive visual timeline & Studio editing

# Render 2x supersampled (3840x2160) and downscale with Lanczos + bt709 color tags
npx remotion render StudioDarkFilm out/vektor_4k.mp4 --scale=2 --codec=h264 --crf=10 --pixel-format=yuv420p
ffmpeg -y -i out/vektor_4k.mp4 -vf "scale=1920:1080:flags=lanczos,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709" \
  -c:v libx264 -profile:v high -level 4.2 -crf 15 -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart out/vektor_x.mp4
```

Built with `@remotion/transitions` (`<TransitionSeries>` + `180deg` shutter `motionBlur`), `@remotion/effects` (`lightLeak()` over WebGL2 ANGLE), atomic `v2.4.0` cutover SVG routing, and `tabular-nums` timeline precision.

### 3. Headless Blender 5.2 Cinema (`blender/`)

1. Generate the 255-frame live OLED telemetry sequence (`1280x640`):
   ```bash
   node blender/generate_oled_sequence.mjs
   ```
2. Run a ~12-second `3x3` multi-camera contact sheet check before rendering full HD frames:
   ```bash
   CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
   /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 \
     --python harness/blender_contact_sheet.py -- blender/scene_2a_hardware_device.py sheet_cinema.png 640 360
   ```
3. Inspect or tweak **`blender/r1_01_cinema.blend`** in Blender 5.2 GUI, or regenerate and render headlessly (`30fps`, `255` frames, `82mm` top-down plunge -> `92mm` 75° macro dial orbit -> `52mm` keycap push-in -> `38mm` low-altitude USB-C flyby -> `70mm` high-arc hero crane):
   ```bash
   /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 \
     --python blender/scene_2a_hardware_device.py -- --render-frames frames_blender 255
   ffmpeg -y -framerate 30 -start_number 1 -i frames_blender/frame_%04d.png \
     -vf "scale=1920:1080:flags=lanczos,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709" \
     -c:v libx264 -profile:v high -level 4.2 -crf 15 -pix_fmt yuv420p \
     -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart output_cinema_x.mp4
   ```

---

## Manual Agent Wiring

Always load `specs/CORE_MOTION.md`, plus **only the one domain module** your scene uses:

- **Gemini / Antigravity:** Reference `specs/CORE_MOTION.md` and the active domain spec in `GEMINI.md` or your task prompt.
- **Claude Code:** Import `@specs/CORE_MOTION.md` in `CLAUDE.md` and load the domain file as a scoped skill or task reference.
- **Cursor:** Place `CORE_MOTION.md` in `.cursor/rules/core-motion.mdc` (`alwaysApply: true`) and mount `motion-2d.md`, `threejs.md`, `blender-bpy.md`, and `glsl.md` with targeted globs/descriptions.
- **Codex:** Reference `specs/CORE_MOTION.md` inside `AGENTS.md`.

## Recommended Open-Source Stack

- Multi-Scene Frame-Deterministic React Video: [remotion-dev/remotion](https://github.com/remotion-dev/remotion)
- 2D DOM / SVG / Text & Physics Timelines: [greensock/GSAP](https://github.com/greensock/GSAP)
- Procedural 3D & Tone Mapping: [mrdoob/three.js](https://github.com/mrdoob/three.js) · [Three.js Docs](https://threejs.org/docs/)
- Merged Post-Processing & Studio IBL: [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) · [pmndrs/drei](https://github.com/pmndrs/drei)
- Modular GLSL & SDF References: [patriciogonzalezvivo/lygia](https://github.com/patriciogonzalezvivo/lygia) · [Inigo Quilez SDFs](https://iquilezles.org/articles/distfunctions/) · [The Book of Shaders](https://thebookofshaders.com/)
- Browser Capture & In-Browser WebCodecs Export: [microsoft/playwright](https://github.com/microsoft/playwright) · [Vanilagy/mediabunny](https://github.com/Vanilagy/mediabunny)

---

Weekly motion teardowns and source updates on X: [@r1vak](https://x.com/r1vak).
