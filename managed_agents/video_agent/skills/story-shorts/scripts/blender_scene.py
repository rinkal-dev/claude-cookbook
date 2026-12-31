"""Render a story plan (from blender_plan.py) as a silent 3D video with Blender. Run inside Blender:

    blender -b --factory-startup --python blender_scene.py -- plan.json character.glb frames_dir [samples]

Builds every setting the story uses, the props of each beat and the animated character, keys
the camera for every frame, then renders JPEG frames (Eevee) into frames_dir. make_short.py
encodes them and lays the captions, narration and sound effects on top with Remotion.
"""

import json
import math
import random
import sys

import bpy
from mathutils import Vector

SKY = {
    "city": "#9fd3ff",
    "room": "#e9dfcf",
    "nature": "#a9ddff",
    "space": "#05060f",
    "stage": "#0b0b12",
    "void": None,  # palette bg
}
CHARACTER_HEIGHT = 1.8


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


def import_character(path, kit):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in new if o.type == "ARMATURE")
    root = arm
    while root.parent is not None:
        root = root.parent
    meshes = [o for o in new if o.type == "MESH"]
    bpy.context.view_layer.update()
    zs = [(o.matrix_world @ Vector(c)).z for o in meshes for c in o.bound_box]
    scale = CHARACTER_HEIGHT / max(1e-6, max(zs) - min(zs))
    root.scale = [s * scale for s in root.scale]
    for m in {s.material for o in meshes for s in o.material_slots if s.material}:
        if m.name.lower().startswith("main") and m.use_nodes:
            bsdf = m.node_tree.nodes.get("Principled BSDF")
            if bsdf:
                bsdf.inputs["Base Color"].default_value = rgb(kit)
    return arm


def find_action(name):
    for a in bpy.data.actions:
        if a.name == name or a.name.endswith(name) or a.name.split("|")[-1] == name:
            return a
    raise SystemExit(
        f"character has no animation named {name!r}: {[a.name for a in bpy.data.actions]}"
    )


def animate_character(arm, beats):
    """One NLA track per beat; later tracks sit on top, so each beat's clip replaces the last."""
    ad = arm.animation_data or arm.animation_data_create()
    ad.action = None
    for track in list(ad.nla_tracks):
        ad.nla_tracks.remove(track)
    for i, b in enumerate(beats):
        action = find_action(b["clip"])
        a0, a1 = action.frame_range
        length = max(1.0, a1 - a0)
        start, end = b["from"], b["from"] + b["duration"]
        track = ad.nla_tracks.new()
        strip = track.strips.new(f"{i}_{b['clip']}", int(start), action)
        if hasattr(strip, "action_slot") and getattr(action, "slots", None):
            strip.action_slot = action.slots[0]
        if b["loop"]:
            strip.repeat = b["duration"] / length
            strip.extrapolation = "NOTHING"
        else:
            play = int(min(length, b["duration"]))
            strip.action_frame_end = a0 + play
            strip.extrapolation = "NOTHING"
            if start + play < end:  # hold the final pose until this beat ends, not beyond
                hold = track.strips.new(f"{i}_hold", int(start + play), action)
                if hasattr(hold, "action_slot") and getattr(action, "slots", None):
                    hold.action_slot = action.slots[0]
                hold.action_frame_start, hold.action_frame_end = a0 + play - 1, a0 + play
                hold.scale = end - start - play
                hold.extrapolation = "NOTHING"
        strip.frame_end = min(strip.frame_end, end)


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
    glb, out_dir = argv[1], argv[2]
    samples = int(argv[3]) if len(argv) > 3 else 16
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = plan["fps"]  # before the import, so animations come in at story fps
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

    arm = import_character(glb, pal["kit"])
    animate_character(arm, plan["beats"])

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
