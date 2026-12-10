import importlib.util
import os
import shutil
import subprocess
import sys
import tempfile
import bpy


def parse_args():
    argv = sys.argv
    if "--" not in argv:
        raise RuntimeError(
            "Usage: Blender --background --factory-startup --python blender_contact_sheet.py -- <scene.py> [out.png] [width] [height]"
        )
    args = argv[argv.index("--") + 1 :]
    if len(args) < 1:
        raise RuntimeError(
            "Missing <scene.py>. Usage: ... -- <scene.py> [out.png] [width] [height]"
        )
    scene_path = os.path.abspath(args[0])
    out_png = os.path.abspath(args[1] if len(args) >= 2 else "blender_contact_sheet.png")
    width = int(args[2]) if len(args) >= 3 else 640
    height = int(args[3]) if len(args) >= 4 else 360
    if width <= 0 or height <= 0:
        raise RuntimeError(f"Invalid width/height: {width}x{height}")
    return scene_path, out_png, width, height


def load_scene_module(scene_path):
    spec = importlib.util.spec_from_file_location("target_blender_scene", scene_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Could not load module from {scene_path}")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    if not hasattr(mod, "build_scene") or not hasattr(mod, "set_state"):
        raise RuntimeError(f"{scene_path} must expose build_scene() and set_state(scene, t)")
    return mod


def preflight_stitcher():
    harness_dir = os.path.dirname(os.path.abspath(__file__))
    stitch_js = os.path.join(harness_dir, "stitch_sheet.mjs")
    if not os.path.exists(stitch_js):
        raise RuntimeError(f"Missing stitch_sheet.mjs at {stitch_js}")
    if shutil.which("node") is None:
        raise RuntimeError("Node.js ('node') not found on PATH; required to stitch contact sheet.")
    subprocess.run(["node", stitch_js, "--check"], check=True)
    return stitch_js


def main():
    scene_path, out_png, width, height = parse_args()
    stitch_js = preflight_stitcher()
    mod = load_scene_module(scene_path)

    scene = mod.build_scene()
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    if scene.render.engine == "BLENDER_EEVEE":
        scene.eevee.taa_render_samples = 16

    timestamps = [0.0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1.0]
    tmp_dir = tempfile.mkdtemp(prefix="blender_sheet_")

    try:
        for i, t in enumerate(timestamps):
            mod.set_state(scene, t)
            scene.render.filepath = os.path.join(tmp_dir, f"sheet_{i:02d}.png")
            bpy.ops.render.render(write_still=True)
            print(f"Rendered sheet frame {i + 1}/9 (t={t:.3f})")

        subprocess.run(["node", stitch_js, tmp_dir, out_png], check=True)
    finally:
        for f in os.listdir(tmp_dir):
            try:
                os.remove(os.path.join(tmp_dir, f))
            except OSError:
                pass
        try:
            os.rmdir(tmp_dir)
        except OSError:
            pass


if __name__ == "__main__":
    main()
