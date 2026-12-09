# blender-bpy.md — Procedural Cinema & Hard-Surface 3D in Headless Blender

Use this module alongside `CORE_MOTION.md` for headless Blender Python (`bpy`) product films and inspectable `.blend` rigs targeting Blender 4.2+ / 5.x LTS.

## 1. Execution & Inspectable `.blend` Output
- Always launch headless with **`--background --factory-startup --python-exit-code 1`** so third-party UI add-ons never stall batch renders and Python tracebacks fail fast.
- Expose **`build_scene()`** + **`set_state(scene, t)`** AND support **`--save-blend <path>`** (`bpy.ops.wm.save_as_mainfile` + `make_paths_relative()`) so the generated `.blend` opens cleanly in the Blender GUI with named collections (`01_Device`, `02_Studio_Set`, `03_Lights_Gobo`, `04_Cameras`).

## 2. Hard-Surface Staging & Live OLED Sequences
- Never leave raw un-beveled `Cube`/`Cylinder` primitives; apply `BevelModifier` (`segments >= 3`, `Shade Smooth`) plus subtle roughness noise breakup (`MapRange`) so brushed metals reflect softly instead of looking plastic.
- Ground devices on an architectural plinth inside a seamless curved cyclorama with real secondary details (e.g. Bezier braided cables, fluted stone edges, out-of-focus background geometry).
- For active screens/displays, render crisp `2x` headless Canvas/Playwright PNG sequences (`oled_0001.png`..) and drive them via Blender's `ShaderNodeTexImage` **`SEQUENCE`** mode (`use_auto_refresh = True`).

## 3. Multi-Camera Cuts, Motion Blur & Blender 5.2 Compositor
- Bind separate telephoto cameras (**`50mm–105mm`**, `use_dof = True`, `aperture_fstop = 1.8–2.8`, tracked `Focus_*` empties) to `scene.timeline_markers` and bake keyframes across the shot timeline. Using separate camera objects prevents `scene.render.use_motion_blur = True` (`motion_blur_shutter = 0.45`) from smearing across editorial cuts.
- Set **`AgX`** (`view_transform = "AgX"`, `look = "AgX - Medium High Contrast"`).
- Wire post-processing in Blender 5.2 via `scene.compositing_node_group` (`CompositorNodeTree` with `NodeSocketColor` output, `CompositorNodeGlare` Type `"Fog Glow"`, subtle `CompositorNodeLensdist`, and soft `EllipseMask` vignette via `ShaderNodeMix` RGBA Multiply). Never put `visible_camera = True` Gobo slats inside camera sightlines.

## 4. Engine Budgets & Visual Critique Loop
- **EEVEE Raytracing (`BLENDER_EEVEE`):** `use_raytracing = True`, `use_bokeh_jittered = False`, `shadow_ray_count = 1`, `shadow_step_count = 6` at `1600×900` (`~1.8–2.3s/frame` on Apple M2) -> FFmpeg Lanczos `1920×1080` `bt709`.
- **Cycles Metal GPU:** `CYCLES` (`METAL`, `64 spp`, `use_denoising = True`) for hero still plates.
- Always run `blender_contact_sheet.py` (`640×360`, 9 frames across all camera cuts) and inspect visually before rendering full video frames.
