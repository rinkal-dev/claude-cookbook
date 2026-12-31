"""Render a story plan (from blender_plan.py) as a silent 3D video with Blender. Run inside Blender:

    blender -b --factory-startup --python blender_scene.py -- plan.json frames_dir [samples]

Builds every setting the story uses, the props of each beat and the animated character, keys
the camera for every frame, then renders JPEG frames (Eevee) into frames_dir. make_short.py
encodes them and lays the captions, narration and sound effects on top with Remotion.
"""

import json
import math
import random
import sys

import bpy

SKY = {
    "city": "#9fd3ff",
    "room": "#e9dfcf",
    "nature": "#a9ddff",
    "space": "#05060f",
    "stage": "#0b0b12",
    "void": None,  # palette bg
}


def rgb(hex_color, alpha=1.0):
    h = hex_color.lstrip("#")
    srgb = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, alpha)


_materials = {}


def mat(color, rough=0.55, metal=0.0, emit=0.0):
    key = (color, rough, metal, emit)
    if key in _materials:
        return _materials[key]
    m = bpy.data.materials.new(f"m{len(_materials)}")
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = rgb(color)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit:
        bsdf.inputs["Emission Color"].default_value = rgb(color)
        bsdf.inputs["Emission Strength"].default_value = emit
    _materials[key] = m
    return m


def add(kind, loc, scale=(1, 1, 1), color="#cccccc", parent=None, bevel=0.0, **mat_kw):
    ops = {
        "cube": lambda: bpy.ops.mesh.primitive_cube_add(size=1),
        "sphere": lambda: bpy.ops.mesh.primitive_uv_sphere_add(
            radius=0.5, segments=32, ring_count=16
        ),
        "cyl": lambda: bpy.ops.mesh.primitive_cylinder_add(radius=0.5, depth=1, vertices=32),
        "cone": lambda: bpy.ops.mesh.primitive_cone_add(radius1=0.5, depth=1, vertices=24),
        "plane": lambda: bpy.ops.mesh.primitive_plane_add(size=1),
        "ico": lambda: bpy.ops.mesh.primitive_ico_sphere_add(radius=0.5, subdivisions=1),
    }
    ops[kind]()
    ob = bpy.context.active_object
    ob.location, ob.scale = loc, scale
    ob.data.materials.append(mat(color, **mat_kw))
    if kind in ("sphere", "cyl", "cone"):
        bpy.ops.object.shade_smooth()
    if bevel:
        mod = ob.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments = bevel, 3
    if parent is not None:
        ob.parent = parent
    return ob


def empty(name):
    ob = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(ob)
    return ob


# ---------------------------------------------------------------- settings


def build_city(root, rnd):
    add("plane", (0, 0, 0), (300, 300, 1), "#8d929b", root, rough=0.9)
    add("plane", (0, 0, 0.005), (4.5, 300, 1), "#3b3f46", root, rough=0.8)  # road
    for y in range(-80, 80, 2):
        add("cube", (0, y, 0.01), (0.12, 0.9, 0.01), "#f4f1e8", root)  # lane marks
    palette = ["#e8d5b7", "#c9d6df", "#f2c6b4", "#b8c4bb", "#d9cbe8", "#f0e2a8"]
    for side in (-1, 1):
        y = -80.0
        while y < 80:
            w, d, h = rnd.uniform(3, 6), rnd.uniform(3, 5), rnd.uniform(5, 18)
            x = side * (6.5 + d / 2 + rnd.uniform(0, 1.5))
            add("cube", (x, y + w / 2, h / 2), (d, w, h), rnd.choice(palette), root, 0.08)
            for wy in range(int(h // 2.2)):  # window strips facing the street
                add(
                    "cube",
                    (x - side * (d / 2 + 0.01), y + w / 2, 1.6 + wy * 2.2),
                    (0.02, w * 0.8, 0.9),
                    "#4a6a8a",
                    root,
                    rough=0.15,
                    metal=0.3,
                )
            y += w + rnd.uniform(0.4, 1.5)
        for ty in range(-80, 80, 9):  # street trees
            add("cyl", (side * 4.0, ty, 0.6), (0.18, 0.18, 1.2), "#6b4a2f", root)
            add("ico", (side * 4.0, ty, 1.7), (1.3, 1.3, 1.3), "#4f9a52", root, rough=0.8)


def build_nature(root, rnd):
    add("plane", (0, 0, 0), (300, 300, 1), "#6fae4f", root, rough=0.95)
    add("plane", (0, 0, 0.005), (2.2, 300, 1), "#c9a978", root, rough=0.95)  # path
    for _ in range(140):
        side = rnd.choice((-1, 1))
        x, y = side * rnd.uniform(3, 30), rnd.uniform(-80, 80)
        h = rnd.uniform(2.5, 5.5)
        add("cyl", (x, y, h * 0.2), (0.25, 0.25, h * 0.4), "#6b4a2f", root)
        add("cone", (x, y, h * 0.65), (h * 0.55, h * 0.55, h * 0.8), "#3f8a46", root, rough=0.8)
    for _ in range(12):
        add(
            "sphere",
            (rnd.choice((-1, 1)) * rnd.uniform(35, 60), rnd.uniform(-60, 120), -6),
            (40, 40, 22),
            "#7fb85d",
            root,
            rough=1.0,
        )
    for _ in range(60):
        add(
            "ico",
            (rnd.uniform(-12, 12), rnd.uniform(-80, 80), 0.1),
            (0.4, 0.4, 0.25),
            "#9a9a92",
            root,
        )


def build_room(root, rnd, accent):
    add("plane", (0, 0, 0), (12, 12, 1), "#b98b5e", root, rough=0.4)
    add("cube", (0, 4, 2), (12, 0.2, 4), "#efe3cf", root)
    add("cube", (-4.5, 0, 2), (0.2, 12, 4), "#e6d6bd", root)
    add("cube", (1.5, 3.88, 2.3), (2.2, 0.05, 1.5), "#bfe3ff", root, emit=2.0)  # window
    add("cube", (2.6, 2.4, 0.45), (2.4, 0.9, 0.9), accent, root, 0.08, rough=0.8)  # sofa
    add("cube", (-2.8, 2.6, 0.4), (1.2, 0.7, 0.8), "#8a5a3a", root, 0.03)  # desk
    add("cyl", (-3.6, 3.2, 0.9), (0.06, 0.06, 1.8), "#333333", root)
    add("sphere", (-3.6, 3.2, 1.9), (0.5, 0.5, 0.5), "#fff3c4", root, emit=6.0)  # lamp
    light = bpy.data.lights.new("lamp", "POINT")
    light.energy, light.color = 250, (1, 0.85, 0.6)
    ob = bpy.data.objects.new("lamp", light)
    bpy.context.scene.collection.objects.link(ob)
    ob.location, ob.parent = (-3.6, 3.0, 1.9), root


def build_space(root, rnd, accent):
    add("plane", (0, 0, 0), (300, 300, 1), "#6d6f78", root, rough=1.0)
    for _ in range(30):
        add(
            "cyl", (rnd.uniform(-25, 25), rnd.uniform(-10, 40), 0.02), (2, 2, 0.08), "#55575f", root
        )
    for _ in range(350):
        d = rnd.uniform(60, 120)
        a, e = rnd.uniform(0, 2 * math.pi), rnd.uniform(0.05, 1.2)
        add(
            "ico",
            (
                d * math.cos(a) * math.cos(e),
                abs(d * math.sin(a)) * math.cos(e) + 10,
                d * math.sin(e),
            ),
            (0.25, 0.25, 0.25),
            "#ffffff",
            root,
            emit=8.0,
        )
    add("sphere", (-14, 60, 16), (18, 18, 18), accent, root, rough=0.7)
    add("cyl", (-14, 60, 16), (30, 30, 0.2), "#d8c79a", root, rough=0.6)  # ring


def build_stage(root, rnd, accent):
    add("cyl", (0, 0, -0.15), (9, 9, 0.3), "#2a2a33", root, rough=0.25)  # top at floor level
    add("cube", (0, 6, 4), (20, 0.3, 8), accent, root, rough=0.9)  # curtain
    for x in range(-9, 10, 1):
        add("cyl", (x, 5.8, 4), (0.5, 0.5, 8), accent, root, rough=0.9)
    light = bpy.data.lights.new("spot", "SPOT")
    light.energy, light.spot_size, light.spot_blend = 4000, math.radians(32), 0.4
    ob = bpy.data.objects.new("spot", light)
    bpy.context.scene.collection.objects.link(ob)
    ob.location, ob.parent = (0, -2, 9), root
    ob.rotation_euler = (math.radians(12), 0, 0)


def build_void(root, rnd, bg):
    add("plane", (0, 0, 0), (300, 300, 1), bg, root, rough=0.7)


# ---------------------------------------------------------------- props


def build_prop(kind, at, accent, parent):
    p = empty(f"prop_{kind}")
    p.location, p.parent = at, parent
    if kind == "ball":
        add("sphere", (0, 0, 0.22), (0.44, 0.44, 0.44), "#ff7b2e", p, rough=0.4)
    elif kind == "box":
        add("cube", (0, 0, 0.3), (0.6, 0.6, 0.6), "#b88a5a", p, 0.02, rough=0.8)
    elif kind == "tree":
        add("cyl", (0, 0, 0.45), (0.2, 0.2, 0.9), "#7b5236", p)
        add("cone", (0, 0, 1.7), (1.4, 1.4, 1.8), "#3f9a4d", p)
    elif kind == "house":
        add("cube", (0, 0, 0.6), (1.6, 1.4, 1.2), "#f0d9b5", p, 0.03)
        add("cone", (0, 0, 1.65), (2.3, 2.3, 0.9), "#c0504d", p)
    elif kind == "car":
        add("cube", (0, 0, 0.4), (1.8, 0.9, 0.45), accent, p, 0.08, rough=0.3, metal=0.4)
        add("cube", (-0.1, 0, 0.8), (1.0, 0.8, 0.4), "#dfe8f0", p, 0.08, rough=0.1)
        for x in (-0.6, 0.6):
            for y in (-0.45, 0.45):
                w = add("cyl", (x, y, 0.2), (0.4, 0.4, 0.15), "#1d1d1d", p)
                w.rotation_euler = (math.pi / 2, 0, 0)
    elif kind == "phone":
        add("cube", (0, 0, 1.1), (0.4, 0.05, 0.75), "#1c1c22", p, 0.03, rough=0.2)
        add("cube", (0, -0.03, 1.1), (0.34, 0.01, 0.65), accent, p, emit=1.5)
    elif kind == "money":
        for i in range(5):
            add("cube", (0, 0, 0.06 + i * 0.13), (0.7, 0.35, 0.1), "#4caf50", p, 0.01)
    elif kind == "trophy":
        add("cyl", (0, 0, 0.08), (0.6, 0.6, 0.15), "#6b4f2a", p)
        add("cyl", (0, 0, 0.45), (0.12, 0.12, 0.6), "#ffcf40", p, rough=0.2, metal=1.0)
        add("cone", (0, 0, 0.95), (0.7, 0.7, -0.5), "#ffcf40", p, rough=0.2, metal=1.0)
    elif kind == "rocket":
        add("cyl", (0, 0, 1.0), (0.5, 0.5, 1.6), "#eeeeee", p, rough=0.3)
        add("cone", (0, 0, 2.1), (0.5, 0.5, 0.6), accent, p)
        add("sphere", (0, -0.26, 1.3), (0.2, 0.05, 0.2), "#5fb8ff", p, emit=1.0)
    return p


# ---------------------------------------------------------------- helpers


def key_visibility(ob, visible_ranges, total):
    """visible_ranges: [(from, to_exclusive)]; constant keys at every change."""
    changes = {0}
    for a, b in visible_ranges:
        changes.update((a, b))
    for f in sorted(c for c in changes if c <= total):
        hidden = not any(a <= f < b for a, b in visible_ranges)
        for o in [ob, *ob.children_recursive]:
            o.hide_render = hidden
            o.keyframe_insert("hide_render", frame=f)
    for o in [ob, *ob.children_recursive]:
        for fc in fcurves(o):
            for kp in fc.keyframe_points:
                kp.interpolation = "CONSTANT"


def fcurves(ob):
    ad = ob.animation_data
    if not ad or not ad.action:
        return []
    act = ad.action
    if hasattr(act, "fcurves"):
        return list(act.fcurves)
    out = []  # Blender 5 slotted actions: fcurves live in layers/strips/channelbags
    for layer in act.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                out.extend(bag.fcurves)
    return out


# ---------------------------------------------------------------- character
# A 3D cartoon person in the Ricks Clips style: a big white egg head with an ink outline, a
# drawn-style face (oval eyes, thick brows, a mouth per expression), a hair cap, a shirt in the
# palette's kit colour, and thin ink limbs with round hands and shoes. Faces -Y (the camera).
# Pivots take the three.js angles from blender_plan.pose_at: three (x, y, z) is Blender
# (x, -z, y), so a three.js euler [rx, ry, rz] is Blender (rx, -rz, ry) in ZYX order.

INK, SKIN, PANTS, MOUTH_RED = "#141414", "#fbf8f2", "#2b2d42", "#5a1414"
HIP_Z, THIGH, SHIN = 0.62, 0.32, 0.30
UPPER_ARM, FOREARM = 0.27, 0.25
HEAD_R = 0.27
BODY_WIDTH = {"thin": 0.8, "standard": 1.0, "fat": 1.3}
BASE_HEIGHT = 1.6  # the model's height at scale 1; a cast `height` scales the whole character
OFFSTAGE = (0, 0, -500)  # where characters who are not in the shot wait


def ink_mat():
    m = mat(INK, rough=0.9)
    m.use_backface_culling = True
    return m


def outline(ob, width=0.012):
    """Inverted-hull ink line around an object (a flipped shell that only shows at the edges)."""
    ob.data.materials.append(ink_mat())
    mod = ob.modifiers.new("ink", "SOLIDIFY")
    mod.thickness, mod.offset, mod.use_flip_normals = width, 1.0, True
    mod.material_offset = len(ob.data.materials) - 1
    return ob


def pivot(name, parent, loc=(0, 0, 0)):
    ob = empty(name)
    ob.parent, ob.location, ob.rotation_mode = parent, loc, "ZYX"
    return ob


def limb(parent, length, radius, color=INK):
    return add("cyl", (0, 0, -length / 2), (radius * 2, radius * 2, length), color, parent)


def on_head(yaw, pitch, out=0.0):
    """Point on the head surface (head pivot space) and the rotation that faces outward there."""
    r = HEAD_R + out
    loc = (
        r * math.sin(yaw) * math.cos(pitch),
        -r * math.cos(yaw) * math.cos(pitch),
        HEAD_R + r * math.sin(pitch) * 1.05,
    )
    return loc, (-pitch, 0.0, yaw)


def mouth_curve(name, pts, parent, width=0.011):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", width, 3
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(len(pts) - 1)
    for bp, (x, z) in zip(sp.bezier_points, pts):  # noqa: B905
        bp.co = (x, 0, z)
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat(INK, rough=0.9))
    ob.parent = parent
    return ob


def build_face(head):
    face = {}
    for side, key in ((1, "eyeL"), (-1, "eyeR")):
        loc, rot = on_head(0.33 * side, 0.1, -0.004)
        eye = add("sphere", loc, (0.075, 0.03, 0.1), INK, head, rough=0.3)
        eye.rotation_euler = rot
        # children sit in the eye's scaled space (a unit sphere of radius 0.5)
        add("sphere", (0.18 * side, -0.45, 0.2), (0.3, 0.3, 0.25), "#ffffff", eye, emit=2.0)
        face[key] = eye
        brow = add("cube", (0, 0, 0), (0.11, 0.025, 0.028), INK, head, 0.008)
        brow.rotation_mode = "YXZ"
        face["brow" + key[-1]] = (brow, side)
    loc, rot = on_head(0.0, -0.3, 0.012)
    mouth = empty("mouth")
    mouth.parent, mouth.location, mouth.rotation_euler = head, loc, rot
    face["mouths"] = {
        "smile": mouth_curve("m_smile", [(-0.075, 0.025), (0, -0.025), (0.075, 0.025)], mouth),
        "frown": mouth_curve("m_frown", [(-0.065, -0.025), (0, 0.02), (0.065, -0.025)], mouth),
        "flat": mouth_curve("m_flat", [(-0.055, 0.0), (0, -0.006), (0.055, 0.004)], mouth),
        "grin": add("sphere", (0, 0, -0.01), (0.17, 0.03, 0.1), MOUTH_RED, mouth, rough=0.6),
        "o": add("sphere", (0, 0, -0.01), (0.075, 0.03, 0.11), MOUTH_RED, mouth, rough=0.6),
        "talk": add("sphere", (0, 0, -0.005), (0.11, 0.03, 0.065), MOUTH_RED, mouth, rough=0.6),
    }
    add("cube", (0, -0.25, 0.25), (0.8, 0.6, 0.28), "#ffffff", face["mouths"]["grin"])  # teeth
    for key in ("grin", "o", "talk"):
        outline(face["mouths"][key], 0.008)
    return face


def build_character(look):
    """One cast member from its look (shirt, hair or None, body, height).
    Returns {name: pivot} for keying, plus the face parts."""
    kit, w = look["shirt"], BODY_WIDTH[look.get("body") or "standard"]
    root = pivot("char", None)
    root.rotation_mode = "XYZ"  # fall (pitch) in the character's own frame, then the turn (yaw)
    root.scale = [look.get("height", BASE_HEIGHT) / BASE_HEIGHT] * 3
    hips = pivot("hips", root, (0, 0, HIP_Z))
    rig = {"root": root, "hips": hips}
    outline(add("sphere", (0, 0, 0.03), (0.34 * w, 0.25 * w, 0.22), PANTS, hips, rough=0.8))
    for side, key in ((1, "legL"), (-1, "legR")):
        leg = pivot(key, hips, (0.085 * w * side, 0, 0))
        limb(leg, THIGH, 0.022)
        knee = pivot(key + "_knee", leg, (0, 0, -THIGH))
        limb(knee, SHIN, 0.02)
        outline(
            add("sphere", (0, -0.05, -SHIN - 0.01), (0.12, 0.2, 0.08), "#1d1d1f", knee, rough=0.5)
        )
        rig[key], rig[key + "_knee"] = leg, knee
    torso = pivot("torso", hips)
    rig["torso"] = torso
    outline(add("sphere", (0, 0, 0.24), (0.36 * w, 0.27 * w, 0.5), kit, torso, rough=0.7))
    for side, key in ((1, "armL"), (-1, "armR")):
        arm = pivot(key, torso, (0.13 * w * side, 0, 0.38))
        limb(arm, UPPER_ARM, 0.018)
        elbow = pivot(key + "_elbow", arm, (0, 0, -UPPER_ARM))
        limb(elbow, FOREARM, 0.017)
        outline(
            add(
                "sphere",
                (0, 0, -FOREARM - 0.02),
                (0.085, 0.085, 0.085),
                SKIN,
                elbow,
                rough=0.6,
                emit=0.25,
            )
        )
        rig[key], rig[key + "_elbow"] = arm, elbow
    head = pivot("head", torso, (0, 0, 0.47))
    rig["head"] = head
    outline(
        add(
            "sphere",
            (0, 0, HEAD_R),
            (HEAD_R * 2, HEAD_R * 2, HEAD_R * 2.1),
            SKIN,
            head,
            rough=0.6,
            emit=0.25,
        ),
        0.014,
    )
    if look.get("hair"):  # null = bald
        hair = add(
            "sphere", (0, 0.05, HEAD_R + 0.075), (0.56, 0.56, 0.5), look["hair"], head, rough=0.85
        )
        outline(hair, 0.014)
    rig["face"] = build_face(head)
    return rig


def _key_rot(ob, euler, f):
    ob.rotation_euler = euler
    ob.keyframe_insert("rotation_euler", frame=f)


def animate_character(rig, frames, name):
    """Key where this character stands, its body pose and its face on every frame of the plan.
    Frames where it is not in the shot park it out of view."""
    face = rig["face"]
    shown = {}
    last = {}
    for f, fr in enumerate(frames):
        actor = fr["actors"].get(name)
        rig["root"].location = actor["loc"] if actor else OFFSTAGE
        rig["root"].keyframe_insert("location", frame=f)
        if not actor:
            continue
        p, fc = actor["pose"], actor["face"]
        _key_rot(rig["root"], (p["rootPitch"], 0, actor["yaw"]), f)
        rig["hips"].location.z = HIP_Z + p["rootY"]
        rig["hips"].keyframe_insert("location", index=2, frame=f)
        _key_rot(rig["torso"], (p["lean"], 0, 0), f)
        _key_rot(rig["head"], (p["headPitch"], 0, p["headYaw"]), f)
        for key in ("armL", "armR"):
            a = p[key]
            _key_rot(rig[key], (a[0], -a[1], 0), f)
            _key_rot(rig[key + "_elbow"], (a[2], 0, 0), f)
        for key in ("legL", "legR"):
            leg = p[key]
            _key_rot(rig[key], (leg[0], 0, 0), f)
            _key_rot(rig[key + "_knee"], (leg[1], 0, 0), f)
        for key in ("eyeL", "eyeR"):
            eye = face[key]
            eye.scale = (0.075 * min(fc["eye"], 1.2), 0.03, 0.1 * fc["eye"])
            eye.keyframe_insert("scale", frame=f)
        brows = (fc["brow_up"], fc["brow_tilt"])
        if last.get("brows") != brows:
            for key in ("browL", "browR"):
                brow, side = face[key]
                loc, rot = on_head(0.33 * side, 0.4 + brows[0] / HEAD_R, 0.004)
                brow.location, brow.rotation_euler = loc, (rot[0], brows[1] * side, rot[2])
                brow.keyframe_insert("location", frame=f)
                brow.keyframe_insert("rotation_euler", frame=f)
            last["brows"] = brows
        for shape, ob in face["mouths"].items():
            vis = shape == fc["mouth"]
            if shown.get(shape) != vis:
                for part in (ob, *ob.children_recursive):  # the grin's teeth go with it
                    part.hide_render = not vis
                    part.keyframe_insert("hide_render", frame=f)
                shown[shape] = vis
    mouth_parts = [p for ob in face["mouths"].values() for p in (ob, *ob.children_recursive)]
    for ob in [face["browL"][0], face["browR"][0], *mouth_parts]:
        for fcu in fcurves(ob):
            for kp in fcu.keyframe_points:
                kp.interpolation = "CONSTANT"


def setup_render(plan, out_dir, samples):
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in _engines() else "BLENDER_EEVEE_NEXT"
    sc.render.resolution_x, sc.render.resolution_y = plan["width"], plan["height"]
    sc.render.resolution_percentage = 100
    sc.render.fps = plan["fps"]
    sc.frame_start, sc.frame_end = 0, plan["frames"] - 1
    sc.eevee.taa_render_samples = samples
    for attr, value in (("use_shadows", True), ("use_raytracing", True), ("use_gtao", True)):
        if hasattr(sc.eevee, attr):
            setattr(sc.eevee, attr, value)
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 92
    sc.render.filepath = f"{out_dir}/f_#####"
    try:
        sc.view_settings.view_transform = "AgX"
        sc.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass


def _engines():
    return {e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items}


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :]
    plan = json.loads(open(argv[0]).read())
    out_dir = argv[1]
    samples = int(argv[2]) if len(argv) > 2 else 16
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = plan["fps"]
    pal = plan["palette"]
    rnd = random.Random(7)
    total = plan["frames"]

    # World colour per beat (sky of its setting).
    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    sc.world = world
    bg_node = world.node_tree.nodes["Background"]
    for b in plan["beats"]:
        bg_node.inputs["Color"].default_value = rgb(SKY[b["setting"]] or pal["bg"])
        bg_node.inputs["Strength"].default_value = 1.0
        bg_node.inputs["Color"].keyframe_insert("default_value", frame=b["from"])

    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sc.collection.objects.link(sun)
    sun.data.energy, sun.data.angle = 3.5, math.radians(8)
    sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-35))
    fill = bpy.data.objects.new("fill", bpy.data.lights.new("fill", "AREA"))
    sc.collection.objects.link(fill)
    fill.data.energy, fill.data.size = 400, 6
    fill.location, fill.rotation_euler = (-3, -6, 4), (math.radians(60), 0, math.radians(-25))

    builders = {
        "city": lambda r: build_city(r, rnd),
        "nature": lambda r: build_nature(r, rnd),
        "room": lambda r: build_room(r, rnd, pal["accent"]),
        "space": lambda r: build_space(r, rnd, pal["accent"]),
        "stage": lambda r: build_stage(r, rnd, pal["accent"]),
        "void": lambda r: build_void(r, rnd, pal["bg"]),
    }
    scroll_roots = []
    for setting in plan["settings"]:
        root = empty(f"set_{setting}")
        builders[setting](root)
        ranges = [
            (b["from"], b["from"] + b["duration"]) for b in plan["beats"] if b["setting"] == setting
        ]
        key_visibility(root, ranges, total)
        if setting in ("city", "nature"):
            scroll_roots.append(root)
    for b in plan["beats"]:
        for p in b["props"]:
            prop = build_prop(p["kind"], p["at"], pal["accent"], None)
            key_visibility(prop, [(b["from"], b["from"] + b["duration"])], total)
            if p["kind"] == "ball":
                for f in range(b["from"], b["from"] + b["duration"], 4):
                    prop.location.z = abs(math.sin((f - b["from"]) / plan["fps"] * 4)) * 0.5
                    prop.keyframe_insert("location", index=2, frame=f)
            elif p["kind"] in ("trophy", "money", "phone"):
                for f in (b["from"], b["from"] + b["duration"]):
                    prop.rotation_euler.z = (f - b["from"]) / plan["fps"] * 0.6
                    prop.keyframe_insert("rotation_euler", index=2, frame=f)

    for name, look in plan["cast"].items():
        animate_character(build_character(look), plan["camera"], name)

    cam_data = bpy.data.cameras.new("cam")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.clip_start, cam_data.clip_end = 0.05, 400
    cam = bpy.data.objects.new("cam", cam_data)
    sc.collection.objects.link(cam)
    sc.camera = cam
    target = empty("cam_target")
    con = cam.constraints.new("TRACK_TO")
    con.target, con.track_axis, con.up_axis = target, "TRACK_NEGATIVE_Z", "UP_Y"
    for f, c in enumerate(plan["camera"]):
        cam.location, target.location = c["loc"], c["target"]
        cam_data.lens = cam_data.sensor_height / 2 / math.tan(math.radians(c["fov"]) / 2)
        cam.keyframe_insert("location", frame=f)
        target.keyframe_insert("location", frame=f)
        cam_data.keyframe_insert("lens", frame=f)
        for root in scroll_roots:
            root.location.y = c["scroll"]
            root.keyframe_insert("location", index=1, frame=f)

    setup_render(plan, out_dir, samples)
    done = {"n": 0}

    def progress(scene, *_):
        done["n"] += 1
        if done["n"] % 15 == 0 or done["n"] == total:
            print(f"blender frame {done['n']}/{total}", flush=True)

    bpy.app.handlers.render_write.append(progress)
    bpy.ops.render.render(animation=True)


if __name__ == "__main__":
    main()
