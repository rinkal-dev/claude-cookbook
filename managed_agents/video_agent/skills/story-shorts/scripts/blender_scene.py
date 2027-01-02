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
    "office": "#120d0a",
    "lab": "#06080c",
}
# Documentary mood: key light colour, key energy factor, world strength (see make_short.MOODS).
MOOD_LIGHT = {
    "neutral": ("#fff1dc", 1.0, 1.0),
    "mysterious": ("#9fb6ff", 0.7, 0.55),
    "curious": ("#ffe3b8", 1.05, 0.9),
    "suspense": ("#ffb08a", 0.85, 0.45),
    "wonder": ("#ffd08a", 1.2, 0.9),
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


def panel_wall(root, y, width, height, color, trim):
    """A wood-panelled wall facing -Y (the camera side) at depth y."""
    add("cube", (0, y, height / 2), (width, 0.2, height), color, root, rough=0.55)
    add("cube", (0, y - 0.12, 0.55), (width, 0.06, 1.1), trim, root, 0.01, rough=0.45)  # wainscot
    for x in range(-6, 7, 2):
        add("cube", (x, y - 0.11, 2.7), (0.08, 0.04, 3.0), trim, root, rough=0.5)  # panel seams
    add("cube", (0, y - 0.13, height - 0.15), (width, 0.1, 0.18), trim, root, 0.01)  # crown


def build_office(root, rnd, accent):
    """An embassy office at night: wood panelling, a tall window, a desk with a green banker's
    lamp, a flag and a bookshelf. The warm lamp against the cold window carries the mood."""
    add("plane", (0, 0, 0), (16, 16, 1), "#4a3020", root, rough=0.6)  # waxed wood floor
    add("plane", (0, 0.8, 0.003), (6.5, 4.5, 1), "#5a1f22", root, rough=0.9)  # rug
    panel_wall(root, 3.2, 14, 5, "#6b4a33", "#4a3222")
    add("cube", (-5, -1.5, 2.5), (0.2, 10, 5), "#5e412d", root)
    add("cube", (3.2, 3.08, 2.6), (1.8, 0.06, 2.6), "#1d2a40", root, emit=1.6)  # window
    add("cube", (3.2, 3.0, 2.6), (0.08, 0.1, 2.6), "#3a2618", root)
    add("cube", (3.2, 3.0, 2.6), (1.8, 0.1, 0.08), "#3a2618", root)
    moon = bpy.data.objects.new("moon", bpy.data.lights.new("moon", "AREA"))
    bpy.context.scene.collection.objects.link(moon)
    moon.data.energy, moon.data.size, moon.data.color = 260, 1.8, (0.55, 0.68, 1.0)
    moon.location, moon.rotation_euler, moon.parent = (
        (3.2, 2.7, 2.6),
        (math.radians(-90), 0, 0),
        root,
    )
    add("cube", (-2.2, 1.6, 0.82), (2.4, 1.1, 0.12), "#4b2e1c", root, 0.02, rough=0.3)  # desk
    add("cube", (-2.2, 1.6, 0.38), (2.2, 0.9, 0.76), "#3d2517", root, 0.02)
    add("cube", (-2.2, 2.4, 1.0), (0.7, 0.12, 1.2), "#5a1f22", root, 0.04)  # chair back
    add("cyl", (-1.4, 1.7, 1.05), (0.1, 0.1, 0.35), "#b08a3c", root, metal=1.0, rough=0.3)
    add("cone", (-1.4, 1.7, 1.28), (0.4, 0.4, 0.16), "#1f5a3a", root, emit=0.6, rough=0.3)
    lamp = bpy.data.objects.new("desk_lamp", bpy.data.lights.new("desk_lamp", "POINT"))
    bpy.context.scene.collection.objects.link(lamp)
    lamp.data.energy, lamp.data.color, lamp.data.shadow_soft_size = 120, (1, 0.8, 0.5), 0.15
    lamp.location, lamp.parent = (-1.4, 1.6, 1.15), root
    add("cyl", (-4.2, 2.4, 1.3), (0.06, 0.06, 2.6), "#c9a44c", root, metal=1.0, rough=0.3)  # flag
    add("cube", (-3.72, 2.4, 2.25), (0.9, 0.02, 0.6), "#e9e4da", root)
    for i in range(3):
        add("cube", (-3.72, 2.39, 2.5 - i * 0.18), (0.9, 0.021, 0.07), "#b22234", root)
    add("cube", (-3.99, 2.385, 2.4), (0.36, 0.022, 0.3), "#3c3b6e", root)
    add("cube", (5.2, 2.8, 1.2), (1.6, 0.4, 2.4), "#3b2516", root, 0.01)  # bookshelf
    for z in (0.5, 1.1, 1.7):
        x = 4.55
        while x < 5.85:
            w = rnd.uniform(0.05, 0.11)
            h = rnd.uniform(0.24, 0.34)
            add("cube", (x + w / 2, 2.65, z - 0.16 + h / 2), (w, 0.26, h),
                rnd.choice(("#7a2e2a", "#2e4a6b", "#6b5a2e", "#3c5a3a", "#8a6a3a")), root)  # fmt: skip
            x += w + 0.01


def build_lab(root, rnd, accent):
    """A dark radio lab: equipment racks with glowing green screens and a workbench."""
    add("plane", (0, 0, 0), (16, 16, 1), "#262b33", root, rough=0.6)
    add("cube", (0, 3.2, 2.5), (14, 0.2, 5), "#1f252e", root, rough=0.8)
    for i, x in enumerate((-3.6, -2.2, 2.2, 3.6)):
        add("cube", (x, 2.6, 1.1), (1.2, 0.7, 2.2), "#39414c", root, 0.02, rough=0.4, metal=0.5)
        for j, z in enumerate((0.7, 1.3, 1.85)):
            glow = 2.5 if (i + j) % 3 == 0 else 1.2
            add("cube", (x, 2.24, z), (0.8, 0.02, 0.32), "#2bd65a", root, emit=glow)
            for k in range(3):
                add("cyl", (x - 0.3 + k * 0.3, 2.23, z - 0.24), (0.05, 0.02, 0.05), "#d9d2c0", root)
    add("cube", (0, 1.9, 0.9), (3.0, 1.0, 0.1), "#4a4f57", root, 0.01, metal=0.6, rough=0.35)
    add("cube", (0, 1.9, 0.43), (2.8, 0.9, 0.85), "#2e3239", root)
    glow = bpy.data.objects.new("lab_glow", bpy.data.lights.new("lab_glow", "POINT"))
    bpy.context.scene.collection.objects.link(glow)
    glow.data.energy, glow.data.color = 180, (0.5, 1.0, 0.65)
    glow.location, glow.parent = (0, 1.4, 2.2), root
    for _ in range(14):  # cables along the floor
        add("cyl", (rnd.uniform(-4, 4), rnd.uniform(1.5, 3), 0.02), (0.04, 0.04, rnd.uniform(0.6, 1.6)),
            "#111418", root).rotation_euler = (math.pi / 2, 0, rnd.uniform(0, math.pi))  # fmt: skip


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
    elif kind == "seal":  # the carved Great Seal: a round wooden plaque with an eagle in relief
        y = 1.6
        add("cyl", (0, 0.06, y / 2), (0.08, 0.08, y), "#6e4527", p)
        for r, d, col in ((0.84, 0.06, "#a0703e"), (0.72, 0.075, "#b98450")):
            add("cyl", (0, 0, y), (r, r, d), col, p, 0.004, rough=0.45).rotation_euler = (
                math.pi / 2, 0, 0)  # fmt: skip
        add("cone", (0, -0.06, y - 0.02), (0.16, 0.16, 0.3), "#6e4527", p).rotation_euler = (
            math.pi, 0, 0)  # fmt: skip
        add("sphere", (0, -0.06, y + 0.17), (0.1, 0.1, 0.1), "#6e4527", p)
        for side in (-1, 1):
            w = add("cube", (side * 0.14, -0.06, y + 0.08), (0.24, 0.03, 0.07), "#6e4527", p, 0.01)
            w.rotation_euler = (0, side * 0.45, 0)
        add("cube", (0, -0.085, y - 0.02), (0.11, 0.03, 0.13), "#8a5a31", p, 0.01)
    elif kind == "transmitter":  # a radio transmitter on a stand, its lamp blinking
        add("cube", (0, 0, 0.4), (0.5, 0.4, 0.8), "#3a3f47", p, 0.02, metal=0.5, rough=0.4)
        add("cube", (0, 0, 1.01), (0.7, 0.38, 0.42), "#4d5a4a", p, 0.02, rough=0.5)
        for x in (-0.18, 0, 0.18):
            add("cyl", (x, -0.2, 1.0), (0.09, 0.09, 0.03), "#d9d2c0", p).rotation_euler = (
                math.pi / 2, 0, 0)  # fmt: skip
        add("cyl", (0.25, 0, 1.7), (0.024, 0.024, 1.0), "#c9ccd6", p, metal=1.0, rough=0.2)
        add("sphere", (-0.25, -0.15, 1.15), (0.07, 0.07, 0.07), "#ff3b2f", p, emit=4.0)
    elif kind == "bug":  # the passive listening device: a small metal cylinder with an antenna
        b = empty("bug_body")
        b.parent, b.location = p, (0, 0, 1.45)
        b.rotation_euler = (0.3, 0.2, 0)
        add("cyl", (0, 0, 0), (0.14, 0.14, 0.18), "#c9ccd6", b, metal=1.0, rough=0.25)
        add("cyl", (0, 0, 0.09), (0.142, 0.142, 0.02), "#8a8f98", b, metal=1.0, rough=0.3)
        add("cyl", (0, 0, -0.26), (0.012, 0.012, 0.34), "#e0e3ea", b, metal=1.0, rough=0.2)
    elif kind == "waves":  # radio waves: rings spreading out from the carving (animated in main)
        for i in range(4):
            bpy.ops.mesh.primitive_torus_add(major_radius=0.5, minor_radius=0.012,
                                             major_segments=96, minor_segments=8)  # fmt: skip
            ring = bpy.context.active_object
            ring.name = f"wave_{i}"
            ring.parent, ring.location = p, (0, -0.06, 1.6)
            ring.rotation_euler = (math.pi / 2, 0, 0)
            ring.data.materials.append(mat("#7fe3ff", emit=6.0))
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


# ---------------------------------------------------------------- 3D RicksClips characters
# A kit character as a solid 3D figure: head and body are a lathe of the kit's own front drawing
# (round head and hat, flattened body), split at the neck so the head turns on its own. The front
# drawing is projected on the front and the back drawing on the back, so every kit face, outfit,
# hat and beard shows as the kit draws it. The face changes per frame (expressions, blinks,
# lip-sync) through an image sequence of the card states. Arms and legs are 3D ink limbs on the
# same pose rig as the procedural character.

KIT_INK = "#2a1a1f"  # char2d.INK
SEG = 64


def _alpha_rows(img, step):
    """[(row from the top, left px, right px)] of the drawing's opaque pixels, every `step` rows."""
    import numpy as np

    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    alpha = px.reshape(h, w, 4)[::-1, :, 3]  # Blender stores rows bottom-up
    rows = []
    for y in range(0, h, step):
        xs = np.nonzero(alpha[y] > 0.5)[0]
        if len(xs):
            rows.append((y, float(xs[0]), float(xs[-1])))
    k = 3  # smooth the outline: no ridges from the drawing's brush edge
    ls, rs = [r[1] for r in rows], [r[2] for r in rows]
    sm = lambda v, i: sum(v[max(0, i - k) : i + k + 1]) / len(v[max(0, i - k) : i + k + 1])  # noqa: E731
    return [(y, sm(ls, i), sm(rs, i)) for i, (y, _, _) in enumerate(rows)]


def _neck(rows):
    """Index of the narrowest row between head and shoulders."""
    n = len(rows)
    lo, hi = int(n * 0.25), max(int(n * 0.25) + 1, int(n * 0.7))
    return min(range(lo, hi), key=lambda i: rows[i][2] - rows[i][1])


def _lathe(name, rows, depth, m_per_px, cx_px, ground_px, tex_w, tex_h):
    """A closed lathe mesh through rows (image px), in metres with z up from the ground; UVs
    'front' and 'back' project the drawings, attribute 'fw' = how much the front one shows."""
    verts, faces, fw, row_of = [], [], [], []
    n = len(rows)
    for i, (y, lft, rgt) in enumerate(rows):
        c, hw = (lft + rgt) / 2, (rgt - lft) / 2
        for j in range(SEG):
            th = 2 * math.pi * j / SEG
            verts.append(((c + hw * math.cos(th) - cx_px) * m_per_px,
                          -hw * depth(i) * math.sin(th) * m_per_px, (ground_px - y) * m_per_px))  # fmt: skip
            fw.append(max(0.0, min(1.0, 0.5 + math.sin(th) * 1.4)))
            row_of.append(i)
    for i in range(n - 1):
        for j in range(SEG):
            a, b = i * SEG + j, i * SEG + (j + 1) % SEG
            faces.append((a, b, b + SEG, a + SEG))
    for end, ri in ((0, 0), (1, n - 1)):  # caps
        y, lft, rgt = rows[ri]
        verts.append((((lft + rgt) / 2 - cx_px) * m_per_px, 0.0, (ground_px - y) * m_per_px))
        fw.append(0.5)
        row_of.append(ri)
        ci = len(verts) - 1
        base = ri * SEG
        for j in range(SEG):
            a, b = base + j, base + (j + 1) % SEG
            faces.append((ci, b, a) if end == 0 else (ci, a, b))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    uf, ub = me.uv_layers.new(name="front"), me.uv_layers.new(name="back")
    attr = me.attributes.new("fw", "FLOAT", "POINT")
    for v in me.vertices:
        attr.data[v.index].value = fw[v.index]
    for loop in me.loops:
        vi = loop.vertex_index
        x, _, z = me.vertices[vi].co
        _, lft, rgt = rows[row_of[vi]]
        c = (lft + rgt) / 2
        px = (x / m_per_px + cx_px - c) * 0.9 + c  # a little inside: the drawing's ink edge is
        py = ground_px - z / m_per_px  # not smeared round the sides (the 3D outline draws it)
        uf.data[loop.index].uv = (px / tex_w, 1 - py / tex_h)
        ub.data[loop.index].uv = (1 - px / tex_w, 1 - py / tex_h)  # seen from behind: mirrored
    for poly in me.polygons:
        poly.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def _kit_material(name, front_img, back_img, frames):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.55

    def tex(img, uv):
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image, t.extension, t.interpolation = img, "EXTEND", "Cubic"
        if img.source == "SEQUENCE":
            t.image_user.frame_duration = frames
            t.image_user.frame_start = 0
            t.image_user.frame_offset = 0
            t.image_user.use_auto_refresh = True
        u = nt.nodes.new("ShaderNodeUVMap")
        u.uv_map = uv
        nt.links.new(u.outputs[0], t.inputs[0])
        return t

    tf, tb = tex(front_img, "front"), tex(back_img, "back")
    at = nt.nodes.new("ShaderNodeAttribute")
    at.attribute_name = "fw"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    nt.links.new(at.outputs["Fac"], mix.inputs["Factor"])
    nt.links.new(tb.outputs["Color"], mix.inputs[6])
    nt.links.new(tf.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    nt.links.new(mix.outputs[2], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.22  # the drawing keeps its colours in shade
    return m


def face_sequence(name, kit, frames, cards_per_frame, seq_dir):
    """An image sequence with the card state of every frame (symlinks to the card PNGs; frames
    off screen show the calm face), loaded as one Blender image."""
    import os

    d = os.path.join(seq_dir, name)
    os.makedirs(d, exist_ok=True)
    for f in range(frames):
        src = kit["cards"].get(cards_per_frame[f] or "", kit["base"])
        dst = os.path.join(d, f"{f + 1:05d}.png")
        if os.path.lexists(dst):
            os.remove(dst)
        os.symlink(src, dst)
    img = bpy.data.images.load(os.path.join(d, "00001.png"))
    img.source = "SEQUENCE"
    return img


def build_kit_character(name, look, kit, face_img, frames):
    """One kit cast member as a 3D figure; the same rig keys as build_character."""
    base = bpy.data.images.load(kit["base"])
    back = bpy.data.images.load(kit["back"])
    tex_w, tex_h = base.size
    scale = tex_w / kit["card_w"]  # texture px per card px
    m_per_px = look.get("height", BASE_HEIGHT) / (kit["px"] * scale)
    ground_px = kit["ground"] * scale
    cx_px = tex_w / 2
    rows = _alpha_rows(base, max(1, round(2 * scale)))
    neck = _neck(rows)
    n = len(rows)

    def depth(i):  # round head and hat, flattened body, eased across the neck
        t = max(0.0, min(1.0, (i - (neck - 4)) / 8))
        return 0.95 + (0.72 - 0.95) * t

    material = _kit_material(f"kit_{name}", face_img, back, frames)
    bottom_z = (ground_px - rows[-1][0]) * m_per_px
    neck_z = (ground_px - rows[neck][0]) * m_per_px
    hip_z = bottom_z + 0.04
    root = pivot(f"char_{name}", None)
    root.rotation_mode = "XYZ"
    hips = pivot("hips", root, (0, 0, hip_z))
    torso = pivot("torso", hips)
    head = pivot("head", torso, (0, 0, neck_z - hip_z))
    rig = {"root": root, "hips": hips, "torso": torso, "head": head, "face": None, "hip_z": hip_z}
    parts = (
        (_lathe("body", rows[max(0, neck - 2) :], lambda i: depth(i + max(0, neck - 2)), m_per_px,
                cx_px, ground_px, tex_w, tex_h), torso, (0, 0, -hip_z)),
        (_lathe("head", rows[: neck + 3], depth, m_per_px, cx_px, ground_px, tex_w, tex_h),
         head, (0, 0, -neck_z)),
    )  # fmt: skip
    for ob, parent, loc in parts:
        ob.data.materials.append(material)
        ob.parent, ob.location = parent, loc
        ink = ob.data.materials
        ink.append(ink_mat())
        sol = ob.modifiers.new("ink", "SOLIDIFY")
        sol.thickness, sol.offset, sol.use_flip_normals = 0.009, 1.0, True
        sol.material_offset = 1
    # 3D ink limbs (the kit draws limbs as ink lines: same colour, round ends)
    r = 9.5 * scale * m_per_px
    shoulder = rows[neck + max(1, (n - neck) // 8)]
    leg_len = hip_z
    arm_len = 0.33 * look.get("height", BASE_HEIGHT)
    torso_w = (rows[neck + (n - neck) // 2][2] - rows[neck + (n - neck) // 2][1]) / 2 * m_per_px
    for side, key in ((1, "legL"), (-1, "legR")):
        leg = pivot(key, hips, (side * min(0.09, torso_w * 0.45), 0, 0))
        add("cyl", (0, 0, -leg_len / 4), (r * 2, r * 2, leg_len / 2), KIT_INK, leg, rough=0.5)
        knee = pivot(key + "_knee", leg, (0, 0, -leg_len / 2))
        add("cyl", (0, 0, -leg_len / 4), (r * 2, r * 2, leg_len / 2), KIT_INK, knee, rough=0.5)
        add("sphere", (0, -0.05, -leg_len / 2 + r), (0.1, 0.19, 0.07), KIT_INK, knee, rough=0.4)
        rig[key], rig[key + "_knee"] = leg, knee
        x = ((shoulder[2] if side > 0 else shoulder[1]) - cx_px) * m_per_px - side * r * 2
        arm = pivot(
            key.replace("leg", "arm"), torso, (x, 0, (ground_px - shoulder[0]) * m_per_px - hip_z)
        )
        add("cyl", (0, 0, -arm_len / 4), (r * 1.8, r * 1.8, arm_len / 2), KIT_INK, arm, rough=0.5)
        elbow = pivot(key.replace("leg", "arm") + "_elbow", arm, (0, 0, -arm_len / 2))
        add("cyl", (0, 0, -arm_len / 4), (r * 1.8, r * 1.8, arm_len / 2), KIT_INK, elbow, rough=0.5)
        add("sphere", (0, 0, -arm_len / 2), (r * 5, r * 5, r * 5), KIT_INK, elbow, rough=0.4)
        rig[key.replace("leg", "arm")], rig[key.replace("leg", "arm") + "_elbow"] = arm, elbow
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
        rig["hips"].location.z = rig.get("hip_z", HIP_Z) + p["rootY"]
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
        if face is None:  # a kit character: its face is the drawing (an image sequence)
            continue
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
    if face is None:
        return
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
        "office": lambda r: build_office(r, rnd, pal["accent"]),
        "lab": lambda r: build_lab(r, rnd, pal["accent"]),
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
            elif p["kind"] == "waves":  # rings grow from the carving and fade
                rings = sorted((c for c in prop.children if c.name.startswith("wave_")),
                               key=lambda c: c.name)  # fmt: skip
                for f in range(b["from"], b["from"] + b["duration"], 2):
                    t = (f - b["from"]) / plan["fps"]
                    for i, ring in enumerate(rings):
                        u = (t * 0.45 + i / 4) % 1
                        ring.scale = [0.4 + u * 2.6] * 2 + [1]
                        ring.keyframe_insert("scale", frame=f)
            elif p["kind"] in ("trophy", "money", "phone"):
                for f in (b["from"], b["from"] + b["duration"]):
                    prop.rotation_euler.z = (f - b["from"]) / plan["fps"] * 0.6
                    prop.keyframe_insert("rotation_euler", index=2, frame=f)

    import os

    seq_dir = os.path.join(os.path.dirname(os.path.abspath(out_dir)), "kitseq")
    kit = plan.get("kit", {})
    for name, look in plan["cast"].items():
        if name in kit:  # a RicksClips character: a solid 3D figure wearing the kit drawings
            cards = [fr["actors"].get(name, {}).get("card") for fr in plan["camera"]]
            face = face_sequence(name, kit[name], total, cards, seq_dir)
            rig = build_kit_character(name, look, kit[name], face, total)
        else:
            rig = build_character(look)
        animate_character(rig, plan["camera"], name)

    if plan.get("mode") == "documentary":  # mood lighting per beat
        for b in plan["beats"]:
            col, k, strength = MOOD_LIGHT.get(b.get("mood", "neutral"), MOOD_LIGHT["neutral"])
            sun.data.color = rgb(col)[:3]
            sun.data.energy = 3.5 * k
            bg_node.inputs["Strength"].default_value = strength
            sun.data.keyframe_insert("color", frame=b["from"])
            sun.data.keyframe_insert("energy", frame=b["from"])
            bg_node.inputs["Strength"].keyframe_insert("default_value", frame=b["from"])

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
