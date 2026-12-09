# motion-harness

Deterministic time contract, 3x3 visual critique loop, and modular specs for building cinema-grade coded motion (Remotion, GSAP 3.13+, Three.js, headless Blender 5.2 `.blend`, and structural GLSL shaders) with AI coding agents.

Companion repo to the playbook on X (`@r1vak`).

## Why a Harness Beats "Better Prompts"

Asking an LLM to *"make a smooth, modern animation"* fails for three engineering reasons:

1. **Blind generation:** The model picks camera coordinates, font sizes, and timings without ever seeing a rendered frame.
2. **Non-deterministic time:** `requestAnimationFrame` delta increments and `Math.random()` break scrubbing, VLM frame inspection, and clean 60fps MP4 capture.
3. **Cross-domain rule bloat:** Stuffing 2D choreography, Three.js lighting, Blender Python, and GLSL math into one monolithic rules file pollutes the context window.

This repo separates the **deterministic harness** (`harness/`), a **34-line core taste spec** (`specs/CORE_MOTION.md`), **4 scoped domain specs** (`specs/motion-2d.md`, `specs/threejs.md`, `specs/blender-bpy.md`, `specs/glsl.md`), and a standalone installable skill bundle (`skills/motion-harness/`).

## Install as an Agent Skill (`npx skills add`)

Install `motion-harness` directly into Gemini / Antigravity, Claude Code, Cursor, or Codex without cloning the full repo:

```bash
npx skills add r1vak/motion-harness
```

## Quick Start (Browser / GSAP 3.13+)

```bash
npm install
npx playwright install chromium

# 1. Capture a 3x3 contact sheet across t = 0.0 -> 1.0 for visual critique
npm run sheet -- demos/scene_1b_apple_editorial.html --width 1920 --height 1080 --out contact_sheet.png

# 2. Export deterministic 60fps frames (add --dpr 2 for 2x supersampling) & encode X-safe bt709 MP4
npm run export -- demos/scene_1b_apple_editorial.html --out-dir frames_gsap --fps 60 --duration 8.5 --width 1920 --height 1080 --dpr 2
bash harness/encode_x_mp4.sh frames_gsap output_gsap_x.mp4 60 "scale=1920:1080:flags=lanczos"
```

> **Using local Chrome without downloading Playwright's Chromium:**
> Install with `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install`, then pass `--chrome "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"` (or set `CHROME_PATH`).

## Remotion Multi-Scene Montage (`remotion-studio/`)

```bash
cd remotion-studio
npm install
npx remotion studio          # Interactive visual timeline & Studio editing
npx remotion render StudioDarkFilm out/remotion_x.mp4 --codec=h264 --crf=15 --pixel-format=yuv420p
```

Built with `@remotion/transitions` (`<TransitionSeries>` + `180deg` shutter `motionBlur`), `@remotion/effects` (`lightLeak()` over WebGL2 ANGLE), and `tabular-nums` timeline precision.

## Headless Blender 5.2 Cinema (`blender/`)

1. Generate the 255-frame live OLED telemetry sequence (`1280×640`):
   ```bash
   node blender/generate_oled_sequence.mjs
   ```
2. Run a ~12-second `3x3` multi-camera contact sheet check before rendering full 1080p frames:
   ```bash
   CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
   /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 \
     --python harness/blender_contact_sheet.py -- blender/scene_2a_hardware_device.py sheet_cinema.png 640 360
   ```
3. Inspect or tweak the saved **`blender/r1_01_cinema.blend`** directly in Blender 5.2 GUI, or regenerate + render headlessly:
   ```bash
   /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 \
     --python blender/scene_2a_hardware_device.py -- --render-frames frames_blender 255
   ffmpeg -y -framerate 30 -start_number 1 -i frames_blender/frame_%04d.png -vf "scale=1920:1080:flags=lanczos" \
     -c:v libx264 -profile:v high -level 4.2 -crf 15 -pix_fmt yuv420p \
     -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart output_cinema_x.mp4
   ```

## Included 3-Engine Commercial Showcase (`1920×1080`)

1. **`remotion-studio/` (`Remotion 4` · 60fps):** **`Vektor` Global Edge Deploy** launch film using `<TransitionSeries>`, `180°` shutter-angle `motionBlur`, WebGL2 `lightLeak()`, global PoP map propagation, and live traffic cutover.
2. **`demos/scene_1b_apple_editorial.html` (`GSAP 3.13+` · 60fps):** **`Solis` Borderless Treasury** editorial commercial powered by `SplitText`, `DrawSVGPlugin`, and `CustomEase` inside one paused master timeline (`tl.progress(t)`).
3. **`blender/r1_01_cinema.blend` + `blender/scene_2a_hardware_device.py` (`Blender 5.2` · 30fps):** Openable 5-camera flyover cinema film (`82mm` top-down plunge -> `92mm` 75° macro dial orbit -> `52mm` keycap slam -> `38mm` low-altitude USB-C flyby -> `70mm` high-arc hero crane) with live 255-frame OLED `Image Sequence`, fluted slate plinth, off-camera Gobo louvers, `use_motion_blur = True`, and Blender 5.2 `CinemaComp` glare.

## Plugging the Specs Into Your Agent

Always load `specs/CORE_MOTION.md`, plus **only the one domain module** your scene uses:

- **Gemini / Antigravity:** Reference `specs/CORE_MOTION.md` and the active domain spec in `GEMINI.md` or your task prompt.
- **Claude Code:** Import `@specs/CORE_MOTION.md` in `CLAUDE.md` and load the domain file as a scoped skill/task reference.
- **Cursor:** Place `CORE_MOTION.md` in `.cursor/rules/core-motion.mdc` (`alwaysApply: true`) and mount `motion-2d.md`, `threejs.md`, `blender-bpy.md`, `glsl.md` with targeted globs/descriptions.
- **Codex:** Reference `specs/CORE_MOTION.md` inside `AGENTS.md`.

## Recommended Open-Source Stack

- Multi-Scene Frame-Deterministic React Video: [remotion-dev/remotion](https://github.com/remotion-dev/remotion)
- 2D DOM / SVG / Text & Physics Timelines: [greensock/GSAP](https://github.com/greensock/GSAP)
- Procedural 3D & Tone Mapping: [mrdoob/three.js](https://github.com/mrdoob/three.js) · [Three.js Docs](https://threejs.org/docs/)
- Merged Post-Processing & Studio IBL: [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) · [pmndrs/drei](https://github.com/pmndrs/drei)
- Modular GLSL & SDF References: [patriciogonzalezvivo/lygia](https://github.com/patriciogonzalezvivo/lygia) · [Inigo Quilez SDFs](https://iquilezles.org/articles/distfunctions/) · [The Book of Shaders](https://thebookofshaders.com/)
- Browser Capture & In-Browser WebCodecs Export: [microsoft/playwright](https://github.com/microsoft/playwright) · [Vanilagy/mediabunny](https://github.com/Vanilagy/mediabunny)
