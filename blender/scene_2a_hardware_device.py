import math
import os
import sys
import bmesh
import bpy
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
OLED_DIR = os.path.join(THIS_DIR, "oled_seq")
TOTAL_FRAMES = 255
FPS = 30
_HANDLES = {}


def clamp(v, lo=0.0, hi=1.0):
    return max(lo, min(hi, v))


def ease_out_expo(x):
    x = clamp(x)
    return 1.0 if x >= 1.0 else 1.0 - math.pow(2.0, -10.0 * x)


def ease_out_cubic(x):
    x = clamp(x)
    return 1.0 - math.pow(1.0 - x, 3.0)


def ease_in_out_cubic(x):
    x = clamp(x)
    return 4.0 * x * x * x if x < 0.5 else 1.0 - math.pow(-2.0 * x + 2.0, 3.0) / 2.0


def spring_press(x):
    x = clamp(x)
    if x <= 0.0 or x >= 1.0:
        return 0.0
    return math.sin(x * math.pi) * math.exp(-1.9 * x)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def get_or_make_collection(name):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def link_to_col(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def make_rounded_slab(name, width, depth, height, radius, segments=10, bevel_w=0.02, bevel_seg=5, location=(0, 0, 0), col=None):
    mesh = bpy.data.meshes.new(name + "_mesh")
    bm = bmesh.new()

    hw = max(0.005, width * 0.5 - radius)
    hd = max(0.005, depth * 0.5 - radius)
    pts = []
    corners = [
        (hw, hd, 0.0, math.pi * 0.5),
        (-hw, hd, math.pi * 0.5, math.pi),
        (-hw, -hd, math.pi, math.pi * 1.5),
        (hw, -hd, math.pi * 1.5, math.tau),
    ]
    for cx, cy, a0, a1 in corners:
        for i in range(segments + 1):
            a = a0 + (a1 - a0) * (i / segments)
            pts.append((cx + math.cos(a) * radius, cy + math.sin(a) * radius))

    vb = [bm.verts.new((x, y, -height * 0.5)) for x, y in pts]
    vt = [bm.verts.new((x, y, height * 0.5)) for x, y in pts]
    bm.faces.new(list(reversed(vb)))
    bm.faces.new(vt)
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([vb[i], vb[j], vt[j], vt[i]])

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    (col or bpy.context.collection).objects.link(obj)
    obj.location = location

    for poly in obj.data.polygons:
        poly.use_smooth = True

    if bevel_w > 0:
        bev = obj.modifiers.new(name="Bevel", type="BEVEL")
        bev.width = bevel_w
        bev.segments = bevel_seg
        bev.limit_method = "ANGLE"
        bev.angle_limit = math.radians(30.0)
        bev.harden_normals = False
    return obj


def make_planar_uv_quad(name, width, height, location=(0, 0, 0), col=None):
    mesh = bpy.data.meshes.new(name + "_mesh")
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    hw = width * 0.5
    hh = height * 0.5
    coords = [(-hw, -hh, 0.0), (hw, -hh, 0.0), (hw, hh, 0.0), (-hw, hh, 0.0)]
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    verts = [bm.verts.new(c) for c in coords]
    face = bm.faces.new(verts)
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    (col or bpy.context.collection).objects.link(obj)
    obj.location = location
    return obj


def make_knurled_dial(name, outer_r=0.70, height=0.35, teeth=60, depth=0.022, location=(0, 0, 0), col=None):
    mesh = bpy.data.meshes.new(name + "_mesh")
    bm = bmesh.new()
    steps = teeth * 2
    pts = []
    for i in range(steps):
        a = (i / steps) * math.tau
        r = outer_r if i % 2 == 0 else (outer_r - depth)
        pts.append((math.cos(a) * r, math.sin(a) * r))

    vb = [bm.verts.new((x, y, 0.0)) for x, y in pts]
    vt = [bm.verts.new((x, y, height)) for x, y in pts]
    bm.faces.new(list(reversed(vb)))
    bm.faces.new(vt)
    for i in range(steps):
        j = (i + 1) % steps
        bm.faces.new([vb[i], vb[j], vt[j], vt[i]])
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    (col or bpy.context.collection).objects.link(obj)
    obj.location = location
    for poly in obj.data.polygons:
        poly.use_smooth = True

    bev = obj.modifiers.new("Bevel", type="BEVEL")
    bev.width = 0.012
    bev.segments = 3
    bev.limit_method = "ANGLE"
    bev.angle_limit = math.radians(38.0)
    return obj


def make_anodized_aluminum_mat():
    mat = bpy.data.materials.new("Anodized_Aluminum")
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.64, 0.67, 0.72, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.93
    bsdf.inputs["Anisotropic"].default_value = 0.45

    coord = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (3.5, 140.0, 3.5)

    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 20.0
    noise.inputs["Detail"].default_value = 8.0

    rough_map = nodes.new("ShaderNodeMapRange")
    rough_map.inputs["From Min"].default_value = 0.25
    rough_map.inputs["From Max"].default_value = 0.75
    rough_map.inputs["To Min"].default_value = 0.22
    rough_map.inputs["To Max"].default_value = 0.32

    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.042
    bump.inputs["Distance"].default_value = 0.004

    links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], rough_map.inputs["Value"])
    links.new(rough_map.outputs["Result"], bsdf.inputs["Roughness"])
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_slate_plinth_mat():
    mat = bpy.data.materials.new("Architectural_Slate")
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.042, 0.046, 0.056, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Specular IOR Level"].default_value = 0.42

    coord = nodes.new("ShaderNodeTexCoord")
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 26.0
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.65

    rmap = nodes.new("ShaderNodeMapRange")
    rmap.inputs["From Min"].default_value = 0.25
    rmap.inputs["From Max"].default_value = 0.75
    rmap.inputs["To Min"].default_value = 0.48
    rmap.inputs["To Max"].default_value = 0.66

    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.065
    bump.inputs["Distance"].default_value = 0.008

    links.new(coord.outputs["Object"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], rmap.inputs["Value"])
    links.new(rmap.outputs["Result"], bsdf.inputs["Roughness"])
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_braided_cable_mat():
    # Reduced bump frequency (11.0 instead of 34.0) + matte roughness (0.66) eliminates moire TAA flicker
    mat = bpy.data.materials.new("Braided_Cable")
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.028, 0.031, 0.038, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.66
    bsdf.inputs["Specular IOR Level"].default_value = 0.35

    coord = nodes.new("ShaderNodeTexCoord")
    wave = nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "DIAGONAL"
    wave.inputs["Scale"].default_value = 11.0
    wave.inputs["Distortion"].default_value = 0.8

    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.055
    bump.inputs["Distance"].default_value = 0.004

    links.new(coord.outputs["Generated"], wave.inputs["Vector"])
    links.new(wave.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_solid_mat(name, color, metallic=0.0, roughness=0.35, coat=0.0, emit_col=None, emit_str=0.0):
    mat = bpy.data.materials.new(name)
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Coat Weight"].default_value = coat
    if emit_col is not None:
        bsdf.inputs["Emission Color"].default_value = (*emit_col, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str
    return mat


def make_oled_sequence_mat():
    mat = bpy.data.materials.new("OLED_Live_Screen")
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.005, 0.007, 0.012, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.06
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Coat Roughness"].default_value = 0.02

    first_frame = os.path.join(OLED_DIR, "oled_0001.png")
    if not os.path.exists(first_frame):
        raise FileNotFoundError(
            f"Missing OLED sequence frame: {first_frame}. "
            "Pre-generate the 255-frame sequence first by running: node blender/generate_oled_sequence.mjs"
        )
    img_seq = bpy.data.images.load(first_frame)
    img_seq.source = "SEQUENCE"

    tex = nodes.new("ShaderNodeTexImage")
    tex.image = img_seq
    tex.extension = "CLIP"
    tex.image_user.frame_duration = TOTAL_FRAMES
    tex.image_user.frame_start = 1
    tex.image_user.frame_offset = 0
    tex.image_user.use_auto_refresh = True
    tex.image_user.use_cyclic = False

    links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 2.35
    return mat


def make_glass_cover_mat():
    mat = bpy.data.materials.new("OLED_Optical_Glass")
    mat.surface_render_method = "BLENDED"
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.94, 0.97, 1.0, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.015
    bsdf.inputs["IOR"].default_value = 1.52
    bsdf.inputs["Alpha"].default_value = 0.075
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Coat Roughness"].default_value = 0.015
    return mat


def add_area_light(name, energy, color, size_x, size_y, loc, target_loc, col):
    ldata = bpy.data.lights.new(name=name, type="AREA")
    ldata.energy = energy
    ldata.color = color
    ldata.shape = "RECTANGLE"
    ldata.size = size_x
    ldata.size_y = size_y
    lobj = bpy.data.objects.new(name, ldata)
    col.objects.link(lobj)
    lobj.location = loc
    direction = Vector(target_loc) - Vector(loc)
    lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return lobj


def add_spot_light(name, energy, color, spot_deg, spot_blend, radius, loc, target_loc, col):
    ldata = bpy.data.lights.new(name=name, type="SPOT")
    ldata.energy = energy
    ldata.color = color
    ldata.spot_size = math.radians(spot_deg)
    ldata.spot_blend = spot_blend
    ldata.shadow_soft_size = radius
    lobj = bpy.data.objects.new(name, ldata)
    col.objects.link(lobj)
    lobj.location = loc
    direction = Vector(target_loc) - Vector(loc)
    lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return lobj


def setup_compositor(scene):
    ng = bpy.data.node_groups.new("CinemaComp", "CompositorNodeTree")
    ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    scene.compositing_node_group = ng
    scene.render.use_compositing = True

    rl = ng.nodes.new("CompositorNodeRLayers")

    glare = ng.nodes.new("CompositorNodeGlare")
    glare.inputs["Type"].default_value = "Fog Glow"
    glare.inputs["Quality"].default_value = "High"
    glare.inputs["Threshold"].default_value = 1.12
    glare.inputs["Strength"].default_value = 0.34
    glare.inputs["Size"].default_value = 0.58

    ld = ng.nodes.new("CompositorNodeLensdist")
    ld.inputs["Dispersion"].default_value = 0.0018
    ld.inputs["Fit"].default_value = True

    mask = ng.nodes.new("CompositorNodeEllipseMask")
    mask.inputs["Size"].default_value = (0.94, 0.94)
    blur = ng.nodes.new("CompositorNodeBlur")
    blur.inputs["Size"].default_value = (360.0, 360.0)

    mix = ng.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value = 0.25

    out = ng.nodes.new("NodeGroupOutput")
    ng.links.new(rl.outputs["Image"], glare.inputs["Image"])
    ng.links.new(glare.outputs["Image"], ld.inputs["Image"])
    ng.links.new(mask.outputs["Mask"], blur.inputs["Image"])
    ng.links.new(ld.outputs["Image"], mix.inputs[6])
    ng.links.new(blur.outputs["Image"], mix.inputs[7])
    ng.links.new(mix.outputs[2], out.inputs["Image"])


def build_cyclorama(col, mat):
    mesh = bpy.data.meshes.new("StudioCyclorama_mesh")
    bm = bmesh.new()
    rows = []
    segs_y = 26
    width = 36.0
    for i in range(segs_y + 1):
        u = i / segs_y
        if u < 0.55:
            y = -18.0 + (u / 0.55) * 26.0
            z = -0.74
        else:
            arc = ((u - 0.55) / 0.45) * (math.pi * 0.5)
            r = 7.5
            y = 8.0 + math.sin(arc) * r
            z = -0.74 + (1.0 - math.cos(arc)) * r
        v_left = bm.verts.new((-width * 0.5, y, z))
        v_right = bm.verts.new((width * 0.5, y, z))
        rows.append((v_left, v_right))
    for i in range(len(rows) - 1):
        bm.faces.new([rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]])
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    cyc = bpy.data.objects.new("Studio_Cyclorama", mesh)
    col.objects.link(cyc)
    for p in cyc.data.polygons:
        p.use_smooth = True
    cyc.data.materials.append(mat)
    return cyc


def build_usb_cable(col, cable_mat, port_frame_mat, plug_mat, ring_mat, boot_mat):
    # Strictly non-overlapping sequential USB-C assembly on left wall (zero coplanar Z-fighting!)
    # 1. Recessed metal port frame on left wall (-2.74 .. -2.84)
    port_frame = make_rounded_slab(
        "R1_USBC_PortFrame", 0.10, 0.38, 0.23, 0.075, segments=6, bevel_w=0.008, bevel_seg=3,
        location=(-2.79, 0.45, -0.02), col=col
    )
    port_frame.data.materials.append(port_frame_mat)

    # 2. Matte charcoal USB-C plug housing (-2.846 .. -3.236, clean 0.006 gap)
    plug = make_rounded_slab(
        "R1_USBC_Plug", 0.390, 0.32, 0.18, 0.064, segments=6, bevel_w=0.014, bevel_seg=3,
        location=(-3.041, 0.45, -0.02), col=col
    )
    plug.data.materials.append(plug_mat)

    # 3. Braun-orange anodized strain ring (-3.240 .. -3.310, clean 0.004 seam gap)
    ring = make_rounded_slab(
        "R1_USBC_AccentRing", 0.070, 0.305, 0.172, 0.058, segments=6, bevel_w=0.008, bevel_seg=3,
        location=(-3.275, 0.45, -0.02), col=col
    )
    ring.data.materials.append(ring_mat)

    # 4. Stepped matte rubber strain-relief boot (-3.314 .. -3.434, clean 0.004 seam gap)
    boot = make_rounded_slab(
        "R1_USBC_StrainBoot", 0.120, 0.17, 0.13, 0.048, segments=6, bevel_w=0.010, bevel_seg=3,
        location=(-3.374, 0.45, -0.02), col=col
    )
    boot.data.materials.append(boot_mat)

    # 5. Braided cable starts inside boot center (-3.41) — never touches orange ring or plug
    curve_data = bpy.data.curves.new("USBC_Braided_Cable", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = 32
    curve_data.bevel_depth = 0.048
    curve_data.bevel_resolution = 8

    spline = curve_data.splines.new("BEZIER")
    pts = [
        ((-3.41, 0.45, -0.02), (-3.26, 0.45, -0.02), (-3.95, 0.45, -0.02)),
        ((-4.52, 0.72, -0.24), (-4.02, 0.48, -0.18), (-5.00, 1.12, -0.25)),
        ((-5.24, 2.28, -0.25), (-5.32, 1.58, -0.25), (-5.08, 3.02, -0.26)),
        ((-4.68, 3.68, -0.42), (-4.96, 3.32, -0.28), (-4.42, 4.12, -0.68)),
        ((-4.12, 5.12, -0.70), (-4.36, 4.56, -0.70), (-3.76, 5.82, -0.70)),
    ]
    spline.bezier_points.add(len(pts) - 1)
    for idx, (co, hl, hr) in enumerate(pts):
        bp = spline.bezier_points[idx]
        bp.co = co
        bp.handle_left_type = "FREE"
        bp.handle_right_type = "FREE"
        bp.handle_left = hl
        bp.handle_right = hr

    cable_obj = bpy.data.objects.new("R1_Braided_Cable", curve_data)
    col.objects.link(cable_obj)
    cable_obj.data.materials.append(cable_mat)
    return cable_obj


def add_tracked_camera(name, lens_mm, fstop, init_loc, init_focus, col):
    focus = bpy.data.objects.new(f"Focus_{name}", None)
    focus.empty_display_size = 0.25
    col.objects.link(focus)
    focus.location = init_focus

    cam_data = bpy.data.cameras.new(name)
    cam_data.lens = lens_mm
    cam_data.clip_start = 0.1
    cam_data.clip_end = 100.0
    cam_data.dof.use_dof = True
    cam_data.dof.focus_object = focus
    cam_data.dof.aperture_fstop = fstop

    cam_obj = bpy.data.objects.new(name, cam_data)
    col.objects.link(cam_obj)
    cam_obj.location = init_loc

    track = cam_obj.constraints.new(type="TRACK_TO")
    track.target = focus
    track.track_axis = "TRACK_NEGATIVE_Z"
    track.up_axis = "UP_Y"
    return cam_obj, focus


def bake_animation(scene):
    h = _HANDLES
    cams = h["cams"]

    # 5 Dynamic Commercial Camera Flyovers across 255 frames (8.5s @ 30fps):
    # Shot 1: 1..44    CAM_01_TopSweep   (82mm)  — high overhead swoop & plunge
    # Shot 2: 45..92   CAM_02_MacroOrbit (92mm)  — curved 75 deg circular orbit around encoder
    # Shot 3: 93..146  CAM_03_Tactile    (52mm)  — fast push-in onto orange slam + live OLED burst
    # Shot 4: 147..196 CAM_04_LowFlyby   (38mm)  — ultra-low grazing USB-C & chamfer fly-past
    # Shot 5: 197..255 CAM_05_HeroCrane  (70mm)  — sweeping right-to-left high-arc hero crane
    for f in range(1, TOTAL_FRAMES + 1):
        # 1. CAM_01_TopSweep
        u1 = ease_out_expo(clamp((f - 1) / 44.0))
        c1_loc = Vector((2.2, -2.4, 8.6)).lerp(Vector((-0.8, -3.2, 5.4)), u1)
        f1_loc = Vector((0.0, 0.15, 0.15)).lerp(Vector((1.05, 0.35, 0.28)), u1)
        cams["c1"][0].location = c1_loc
        cams["c1"][1].location = f1_loc
        cams["c1"][0].keyframe_insert("location", frame=f)
        cams["c1"][1].keyframe_insert("location", frame=f)

        # 2. CAM_02_MacroOrbit (true circular orbital arc around encoder center — radius 3.85 -> 3.45 keeps whole dial crisp)
        u2 = ease_in_out_cubic(clamp((f - 45) / 47.0))
        ang = math.radians(-16.0 - 76.0 * u2)
        rad = 3.85 - 0.40 * u2
        c2_loc = Vector((
            1.76 + math.cos(ang) * rad,
            0.58 + math.sin(ang) * rad,
            1.38 + 0.44 * u2,
        ))
        f2_loc = Vector((1.72, 0.56, 0.42)).lerp(Vector((1.55, 0.50, 0.40)), u2)
        cams["c2"][0].location = c2_loc
        cams["c2"][1].location = f2_loc
        cams["c2"][0].keyframe_insert("location", frame=f)
        cams["c2"][1].keyframe_insert("location", frame=f)

        # 3. CAM_03_TactileSnap (full OLED + orange keycap uncropped)
        u3 = ease_out_cubic(clamp((f - 93) / 53.0))
        c3_loc = Vector((1.85, -6.45, 4.55)).lerp(Vector((0.45, -5.05, 3.65)), u3)
        f3_loc = Vector((0.28, 0.02, 0.28)).lerp(Vector((0.08, 0.04, 0.28)), u3)
        cams["c3"][0].location = c3_loc
        cams["c3"][1].location = f3_loc
        cams["c3"][0].keyframe_insert("location", frame=f)
        cams["c3"][1].keyframe_insert("location", frame=f)

        # 4. CAM_04_LowFlyby (wide 38mm low-altitude grazing fly-past across USB-C plug -> chassis edge)
        u4 = ease_in_out_cubic(clamp((f - 147) / 49.0))
        c4_loc = Vector((-6.35, -2.55, 0.90)).lerp(Vector((0.75, -6.10, 1.52)), u4)
        c4_loc.y -= math.sin(u4 * math.pi) * 0.65  # smooth lateral swoop clearance
        f4_loc = Vector((-2.45, 0.38, 0.04)).lerp(Vector((0.20, -0.10, 0.14)), u4)
        cams["c4"][0].location = c4_loc
        cams["c4"][1].location = f4_loc
        cams["c4"][0].keyframe_insert("location", frame=f)
        cams["c4"][1].keyframe_insert("location", frame=f)

        # 5. CAM_05_HeroCrane (high-arc swing right -> left + crane settle f=236..255)
        u5 = ease_out_expo(clamp((f - 197) / 42.0))
        arc_ang = math.radians(-52.0 - 54.0 * u5)
        arc_r = 11.4 + 4.4 * u5
        c5_loc = Vector((
            math.cos(arc_ang) * arc_r,
            math.sin(arc_ang) * arc_r,
            4.55 + 3.50 * u5,
        ))
        f5_loc = Vector((0.0, 0.05, 0.12)).lerp(Vector((-0.55, 0.20, -0.10)), u5)
        cams["c5"][0].location = c5_loc
        cams["c5"][1].location = f5_loc
        cams["c5"][0].keyframe_insert("location", frame=f)
        cams["c5"][1].keyframe_insert("location", frame=f)

        # Dial rotation synced cleanly with Shots 1-2
        rot_u = ease_out_cubic(clamp((f - 10) / 86.0))
        h["dial"].rotation_euler = (0.0, 0.0, -rot_u * math.radians(145.0))
        h["dial"].keyframe_insert("rotation_euler", frame=f)

        # Tactile orange keycap slam inside Shot 3 (frames 100..118)
        press = spring_press(clamp((f - 100) / 18.0))
        h["btn"].location = (1.76, -0.88, 0.33 - 0.070 * press)
        h["btn"].keyframe_insert("location", frame=f)

        # Status LED ignites orange with Fog Glow halation on keycap bottom-out (f=104)
        trig = ease_out_expo(clamp((f - 102) / 8.0))
        bsdf_led = h["led_mat"].node_tree.nodes["Principled BSDF"]
        led_str = 0.45 + 7.4 * trig
        bsdf_led.inputs["Emission Strength"].default_value = led_str
        bsdf_led.inputs["Emission Strength"].keyframe_insert("default_value", frame=f)
        col_led = (0.22, 0.78, 1.0, 1.0) if trig < 0.35 else (1.0, 0.31, 0.06, 1.0)
        bsdf_led.inputs["Emission Color"].default_value = col_led
        bsdf_led.inputs["Emission Color"].keyframe_insert("default_value", frame=f)

        # Off-camera Gobo key spot sweep across scene
        gobo_u = ease_in_out_cubic(clamp((f - 1) / (TOTAL_FRAMES - 1)))
        kloc = Vector((-8.8 + gobo_u * 2.4, -2.6 + gobo_u * 1.2, 6.2))
        h["gobo_key"].location = kloc
        kdir = Vector((0.3, 0.2, -0.1)) - kloc
        h["gobo_key"].rotation_euler = kdir.to_track_quat("-Z", "Y").to_euler()
        h["gobo_key"].keyframe_insert("location", frame=f)
        h["gobo_key"].keyframe_insert("rotation_euler", frame=f)


def build_scene():
    clear_scene()
    scene = bpy.context.scene

    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = 20
    scene.eevee.use_raytracing = True
    scene.eevee.use_bokeh_jittered = False
    scene.eevee.shadow_ray_count = 1
    scene.eevee.shadow_step_count = 6
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.45

    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = TOTAL_FRAMES
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.14

    setup_compositor(scene)

    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.008, 0.010, 0.015, 1.0)
    bg.inputs["Strength"].default_value = 0.85

    col_dev = get_or_make_collection("01_Device")
    col_set = get_or_make_collection("02_Studio_Set")
    col_lgt = get_or_make_collection("03_Lights_Gobo")
    col_cam = get_or_make_collection("04_Cameras")

    # Materials
    alu_mat = make_anodized_aluminum_mat()
    dark_alu = make_solid_mat("Dark_Aluminum", (0.065, 0.072, 0.088), metallic=0.90, roughness=0.28)
    port_frame_mat = make_solid_mat("USBC_Port_Frame", (0.075, 0.082, 0.095), metallic=0.65, roughness=0.40)
    plug_housing_mat = make_solid_mat("USBC_Plug_Housing", (0.032, 0.035, 0.042), metallic=0.20, roughness=0.48)
    ring_orange_mat = make_solid_mat("USBC_Orange_Ring", (0.95, 0.19, 0.04), metallic=0.0, roughness=0.35, coat=0.15)
    boot_mat = make_solid_mat("USBC_Strain_Boot", (0.025, 0.027, 0.033), metallic=0.0, roughness=0.58)
    orange_mat = make_solid_mat("Braun_Orange", (0.95, 0.18, 0.04), metallic=0.0, roughness=0.29, coat=0.28)
    key_mat = make_solid_mat("Charcoal_Key", (0.038, 0.042, 0.052), metallic=0.04, roughness=0.40)
    hole_mat = make_solid_mat("Speaker_Hole", (0.006, 0.008, 0.011), metallic=0.0, roughness=0.85)
    led_mat = make_solid_mat("Status_LED", (0.22, 0.78, 1.0), metallic=0.0, roughness=0.10, emit_col=(0.22, 0.78, 1.0), emit_str=0.45)
    oled_mat = make_oled_sequence_mat()
    glass_mat = make_glass_cover_mat()
    slate_mat = make_slate_plinth_mat()
    cyc_mat = make_solid_mat("Studio_Cyclorama", (0.015, 0.018, 0.025), metallic=0.0, roughness=0.72)
    cable_mat = make_braided_cable_mat()
    gobo_mat = make_solid_mat("Gobo_MatteBlack", (0.005, 0.005, 0.005), metallic=0.0, roughness=0.95)

    # ─── 01_Device ───
    body = make_rounded_slab("R1_Chassis", 5.6, 3.5, 0.56, 0.28, segments=12, bevel_w=0.036, bevel_seg=5, location=(0, 0, -0.02), col=col_dev)
    body.data.materials.append(alu_mat)

    bezel = make_rounded_slab("R1_ScreenBezel", 3.35, 1.72, 0.05, 0.14, segments=8, bevel_w=0.012, bevel_seg=4, location=(-0.82, 0.58, 0.265), col=col_dev)
    bezel.data.materials.append(dark_alu)

    oled_quad = make_planar_uv_quad("R1_OLED", 3.12, 1.56, location=(-0.82, 0.58, 0.292), col=col_dev)
    oled_quad.data.materials.append(oled_mat)

    oled_glass = make_rounded_slab("R1_OLEDGlass", 3.22, 1.62, 0.022, 0.10, segments=6, bevel_w=0.006, bevel_seg=3, location=(-0.82, 0.58, 0.306), col=col_dev)
    oled_glass.data.materials.append(glass_mat)

    collar = make_rounded_slab("R1_DialCollar", 1.58, 1.58, 0.05, 0.78, segments=28, bevel_w=0.015, bevel_seg=4, location=(1.76, 0.58, 0.265), col=col_dev)
    collar.data.materials.append(dark_alu)

    dial_group = bpy.data.objects.new("R1_DialGroup", None)
    col_dev.objects.link(dial_group)
    dial_group.location = (1.76, 0.58, 0.29)

    dial = make_knurled_dial("R1_Dial", outer_r=0.70, height=0.35, teeth=60, depth=0.022, location=(0, 0, 0), col=col_dev)
    dial.data.materials.append(alu_mat)
    dial.parent = dial_group

    dot_mark = make_rounded_slab("R1_DialDot", 0.10, 0.22, 0.03, 0.045, segments=6, bevel_w=0.006, bevel_seg=3, location=(0.0, 0.42, 0.352), col=col_dev)
    dot_mark.data.materials.append(orange_mat)
    dot_mark.parent = dial_group

    btn_recess = make_rounded_slab("R1_BtnRecess", 1.04, 0.94, 0.04, 0.16, segments=8, bevel_w=0.01, bevel_seg=3, location=(1.76, -0.88, 0.265), col=col_dev)
    btn_recess.data.materials.append(dark_alu)

    hero_btn = make_rounded_slab("R1_OrangeBtn", 0.88, 0.78, 0.18, 0.12, segments=8, bevel_w=0.022, bevel_seg=4, location=(1.76, -0.88, 0.33), col=col_dev)
    hero_btn.data.materials.append(orange_mat)

    k1 = make_rounded_slab("R1_Key1", 0.92, 0.78, 0.14, 0.12, segments=8, bevel_w=0.018, bevel_seg=4, location=(-0.15, -0.88, 0.31), col=col_dev)
    k1.data.materials.append(key_mat)
    k2 = make_rounded_slab("R1_Key2", 0.92, 0.78, 0.14, 0.12, segments=8, bevel_w=0.018, bevel_seg=4, location=(0.82, -0.88, 0.31), col=col_dev)
    k2.data.materials.append(key_mat)

    led = make_rounded_slab("R1_StatusLED", 0.26, 0.06, 0.024, 0.025, segments=4, bevel_w=0.005, bevel_seg=2, location=(1.76, -0.31, 0.272), col=col_dev)
    led.data.materials.append(led_mat)

    for row in range(4):
        for col_i in range(6):
            hx = -2.26 + col_i * 0.24
            hy = -1.24 + row * 0.24
            bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.046, depth=0.02, location=(hx, hy, 0.262))
            h = bpy.context.active_object
            h.name = f"SpeakerHole_{row}_{col_i}"
            h.data.materials.append(hole_mat)
            link_to_col(h, col_dev)

    build_usb_cable(col_dev, cable_mat, port_frame_mat, plug_housing_mat, ring_orange_mat, boot_mat)

    # ─── 02_Studio_Set ───
    build_cyclorama(col_set, cyc_mat)

    plinth = make_rounded_slab("Studio_SlatePlinth", 8.8, 5.4, 0.44, 0.32, segments=10, bevel_w=0.035, bevel_seg=4, location=(0.0, 0.0, -0.52), col=col_set)
    plinth.data.materials.append(slate_mat)

    for i in range(-14, 15):
        rx = i * 0.27
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.075, depth=0.40, location=(rx, -2.71, -0.52))
        rib = bpy.context.active_object
        rib.name = f"PlinthRib_Front_{i}"
        rib.data.materials.append(slate_mat)
        link_to_col(rib, col_set)

    bg_block = make_rounded_slab("Studio_BgMonolith", 3.2, 1.8, 2.2, 0.14, segments=6, bevel_w=0.03, bevel_seg=3, location=(4.8, 4.9, 0.35), col=col_set)
    bg_block.rotation_euler = (0.0, 0.0, math.radians(-22.0))
    bg_block.data.materials.append(slate_mat)

    # ─── 03_Lights_Gobo ───
    gobo_key = add_spot_light(
        "Cinema_Gobo_SpotKey",
        energy=2200.0,
        color=(1.0, 0.88, 0.75),
        spot_deg=54.0,
        spot_blend=0.35,
        radius=0.22,
        loc=(-8.8, -2.6, 6.2),
        target_loc=(0.3, 0.2, -0.1),
        col=col_lgt,
    )

    for idx in range(5):
        gx = -6.2 + (idx - 2) * 0.44
        slat = make_rounded_slab(
            f"Gobo_Blade_{idx}",
            0.16, 4.8, 0.03, 0.01, segments=2, bevel_w=0.0,
            location=(gx, -1.6, 4.65),
            col=col_lgt,
        )
        slat.rotation_euler = (0.0, math.radians(42.0), math.radians(-16.0))
        slat.visible_camera = False
        slat.data.materials.append(gobo_mat)

    add_area_light("Cinema_SoftFill", 52.0, (0.80, 0.88, 1.0), 8.5, 4.5, (-4.8, -8.2, 4.6), (0.0, 0.0, 0.0), col_lgt)
    add_area_light("Cinema_WarmRim", 240.0, (1.0, 0.74, 0.50), 6.2, 1.1, (4.8, 5.2, 2.0), (0.2, 0.1, 0.15), col_lgt)
    add_area_light("Cinema_CoolKicker", 215.0, (0.58, 0.82, 1.0), 5.2, 2.2, (-6.8, 2.4, 2.2), (-1.8, 0.4, -0.2), col_lgt)

    # ─── 04_Cameras: 5 Cinema Flyover Cameras + Timeline Markers ───
    c1 = add_tracked_camera("CAM_01_TopSweep", 82.0, 2.2, (2.2, -2.4, 8.6), (0.0, 0.15, 0.15), col_cam)
    c2 = add_tracked_camera("CAM_02_MacroOrbit", 92.0, 2.2, (5.46, -0.48, 1.38), (1.72, 0.56, 0.42), col_cam)
    c3 = add_tracked_camera("CAM_03_TactileSnap", 52.0, 2.2, (1.85, -6.45, 4.55), (0.28, 0.02, 0.28), col_cam)
    c4 = add_tracked_camera("CAM_04_LowFlyby", 38.0, 2.0, (-6.35, -2.55, 0.90), (-2.45, 0.38, 0.04), col_cam)
    c5 = add_tracked_camera("CAM_05_HeroCrane", 70.0, 2.8, (7.0, -8.98, 4.55), (0.0, 0.05, 0.12), col_cam)

    markers = [
        ("Cut_01_TopSweep", 1, c1[0]),
        ("Cut_02_MacroOrbit", 45, c2[0]),
        ("Cut_03_TactileSnap", 93, c3[0]),
        ("Cut_04_LowFlyby", 147, c4[0]),
        ("Cut_05_HeroCrane", 197, c5[0]),
    ]
    for m_name, m_frame, m_cam in markers:
        m = scene.timeline_markers.new(m_name, frame=m_frame)
        m.camera = m_cam
    scene.camera = c1[0]

    _HANDLES.clear()
    _HANDLES.update({
        "cams": {"c1": c1, "c2": c2, "c3": c3, "c4": c4, "c5": c5},
        "dial": dial_group,
        "btn": hero_btn,
        "led_mat": led_mat,
        "gobo_key": gobo_key,
    })

    bake_animation(scene)
    scene.frame_set(1)
    return scene


def active_camera_for_frame(scene, frame):
    best_marker = None
    for m in scene.timeline_markers:
        if m.camera is not None and m.frame <= frame:
            if best_marker is None or m.frame > best_marker.frame:
                best_marker = m
    if best_marker is not None:
        scene.camera = best_marker.camera


def set_state(scene, t):
    t = clamp(t, 0.0, 1.0)
    frame = max(1, min(TOTAL_FRAMES, round(1 + t * (TOTAL_FRAMES - 1))))
    scene.frame_set(frame)
    active_camera_for_frame(scene, frame)


def main():
    argv = sys.argv
    if "--" not in argv:
        return
    args = argv[argv.index("--") + 1 :]
    if not args:
        return

    cmd = args[0]
    if cmd == "--save-blend" and len(args) >= 2:
        blend_path = os.path.abspath(args[1])
        os.makedirs(os.path.dirname(blend_path), exist_ok=True)
        scene = build_scene()
        set_state(scene, 0.94)
        bpy.ops.wm.save_as_mainfile(filepath=blend_path)
        bpy.ops.file.make_paths_relative()
        bpy.ops.wm.save_as_mainfile(filepath=blend_path)
        print(f"Saved 5-shot cinema .blend scene -> {blend_path}")
        return

    if cmd == "--render-cycles-still" and len(args) >= 3:
        out_png = os.path.abspath(args[1])
        target_frame = int(args[2])
        os.makedirs(os.path.dirname(out_png), exist_ok=True)
        scene = build_scene()
        scene.frame_set(target_frame)
        active_camera_for_frame(scene, target_frame)

        scene.render.engine = "CYCLES"
        prefs = bpy.context.preferences.addons["cycles"].preferences
        selected_backend = "CPU"
        for backend in ("METAL", "OPTIX", "CUDA"):
            try:
                prefs.compute_device_type = backend
                prefs.get_devices()
                matched = [d for d in prefs.devices if d.type == backend]
                if matched:
                    for d in prefs.devices:
                        d.use = (d.type == backend)
                    selected_backend = backend
                    break
            except Exception:
                continue
        scene.cycles.device = "CPU" if selected_backend == "CPU" else "GPU"
        scene.cycles.samples = 64
        scene.cycles.use_denoising = True
        scene.render.use_motion_blur = False
        scene.render.resolution_x = 1920
        scene.render.resolution_y = 1080
        scene.render.image_settings.file_format = "PNG"
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"Rendered Cycles {selected_backend} hero still (frame {target_frame}) -> {out_png}")
        return

    if cmd == "--render-list" and len(args) >= 3:
        out_dir = os.path.abspath(args[1])
        frames = [int(x) for x in args[2].split(",")]
        os.makedirs(out_dir, exist_ok=True)
        scene = build_scene()
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.compression = 0
        for f in frames:
            scene.frame_set(f)
            active_camera_for_frame(scene, f)
            scene.render.filepath = os.path.join(out_dir, f"frame_{f:04d}.png")
            bpy.ops.render.render(write_still=True)
            print(f"Rendered test frame {f}")
        return

    if cmd == "--render-frames" and len(args) >= 2:
        out_dir = os.path.abspath(args[1])
        num_frames = int(args[2]) if len(args) >= 3 else TOTAL_FRAMES
        os.makedirs(out_dir, exist_ok=True)
        scene = build_scene()
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.compression = 0
        for f in range(1, num_frames + 1):
            scene.frame_set(f)
            active_camera_for_frame(scene, f)
            scene.render.filepath = os.path.join(out_dir, f"frame_{f:04d}.png")
            bpy.ops.render.render(write_still=True)
            if f % 30 == 0 or f == num_frames:
                print(f"Cinema Blender rendered {f}/{num_frames}")


if __name__ == "__main__":
    main()
