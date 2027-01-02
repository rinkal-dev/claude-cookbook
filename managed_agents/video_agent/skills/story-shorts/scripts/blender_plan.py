"""Turn a story timeline into a frame-by-frame plan for the Blender renderer (pure Python, no bpy).

The plan mirrors the Remotion renderer (remotion/src/CameraRig.tsx, Figure.tsx, World.tsx) so a
Blender render cuts, frames and moves the same way: same camera presets, punch-in, handheld
shake, world scroll for walk/run, and the same props around the character. Coordinates are
returned in Blender's frame (Z up, the character at the origin facing -Y, toward the camera).

The character is a 3D cartoon person in the Ricks Clips style (big white head, drawn-style face,
ink limbs). Its body pose per frame is a port of remotion/src/poses.ts (angles in radians, in the
three.js convention that file uses); its face per frame (expression, blink, lip-sync from the
caption word timings) is worked out here too, so blender_scene.py only builds and keys.
"""

from __future__ import annotations

import math

# Face per action: mouth shape, brow raise (metres), brow tilt (radians, + = worried), eye size.
EXPRESSIONS = {
    "idle": ("smile", 0.0, 0.0, 1.0),
    "walk": ("smile", 0.0, 0.0, 1.0),
    "run": ("flat", -0.01, -0.3, 1.0),
    "point": ("grin", 0.01, 0.0, 1.0),
    "shock": ("o", 0.04, 0.15, 1.35),
    "fall": ("o", 0.03, 0.25, 1.2),
    "celebrate": ("grin", 0.03, 0.0, 1.1),
    "think": ("flat", 0.02, -0.2, 0.9),
    "wave": ("grin", 0.01, 0.0, 1.0),
    "sad": ("frown", 0.0, 0.4, 0.85),
}
MOUTHS = ("smile", "grin", "o", "frown", "flat", "talk")
BLINK_EVERY, BLINK_FRAMES = 97, 4  # frames
SPEED = {"walk": 1.4, "run": 5.0}  # world scroll, metres per second (as in poses.ts)
PROP_SLOTS = [(1.25, 0.0, 0.35), (-1.25, 0.0, 0.35), (2.2, 0.0, -1.2), (-2.2, 0.0, -1.2)]
# Documentary sets and cameras the Blender engine does not build yet: the nearest it has.
SET_FALLBACK = {"office": "room", "lab": "room"}
CAMERA_FALLBACK = {"insert": "close", "reveal": "push"}


def to_blender(v: tuple[float, float, float]) -> tuple[float, float, float]:
    """three.js (Y up, camera on +Z) -> Blender (Z up, camera on -Y)."""
    x, y, z = v
    return (x, -z, y)


def shot_for(camera: str, t: float, portrait: bool) -> tuple[list[float], list[float], float]:
    """(position, target, vertical fov in degrees) in three.js coordinates; see CameraRig.tsx."""
    far = 1.12 if portrait else 1.0
    if camera == "wide":
        return [0.6 + t * 0.15, 1.7, 6.5 * far], [0, 1.1, 0], 40
    if camera == "close":
        return [0.35, 1.62, 2.1 * far - t * 0.08], [0, 1.5, 0], 35
    if camera == "low":
        return [1.1, 0.35, 3.1 * far], [0, 1.3, 0], 45
    if camera == "high":
        return [0.5, 5.5, 4.8 * far], [0, 0.8, 0], 40
    if camera == "orbit":
        a, r = 0.6 + t * 0.55, 4.2 * far
        return [math.sin(a) * r, 1.6, math.cos(a) * r], [0, 1.1, 0], 40
    if camera == "side":
        return [4.2 * far, 1.3, 0.6 - t * 0.1], [0, 1.1, 0], 38
    if camera == "push":
        return [0, 1.5, (5.5 - min(t, 2) * 1.2) * far], [0, 1.35, 0], 38
    raise ValueError(f"unknown camera {camera!r}")


def camera_at(cut: dict, frame_in_cut: int, fps: int, portrait: bool, grounded: bool) -> dict:
    t = frame_in_cut / fps
    pos, target, fov = shot_for(cut["camera"], t, portrait)
    if grounded:  # character lying down: frame the floor
        target = [0, 0.25, -0.6]
        pos[1] = min(pos[1], 1.6)
    elif portrait:  # keep the character in the upper half, captions go below
        target[1] -= 0.12 if cut["camera"] == "close" else 0.3 if cut["camera"] == "side" else 0.5
    punch = max(0.0, 1 - frame_in_cut / 6)
    pos = [
        pos[0] + math.sin(t * 7.3) * 0.012 + math.sin(t * 13.1) * 0.006,
        pos[1] + math.sin(t * 9.7) * 0.01,
        pos[2],
    ]
    return {
        "loc": to_blender(tuple(pos)),
        "target": to_blender(tuple(target)),
        "fov": fov * (1 + 0.18 * punch * punch),
    }


def _ease(x: float) -> float:
    return 0.0 if x <= 0 else 1.0 if x >= 1 else x * x * (3 - 2 * x)


def _base() -> dict:
    return {
        "rootY": 0.0,
        "rootPitch": 0.0,
        "lean": 0.0,
        "headPitch": 0.0,
        "headYaw": 0.0,
        "armL": [0.0, 0.12, -0.15],
        "armR": [0.0, -0.12, -0.15],
        "legL": [0.0, 0.0],
        "legR": [0.0, 0.0],
    }


def _gait(t: float, hz: float, stride: float, arm_swing: float, lean: float) -> dict:
    p = _base()
    ph = t * math.pi * 2 * hz
    s = math.sin(ph)
    p["legL"] = [-stride * s, max(0.0, math.sin(ph + math.pi / 2)) * stride * 1.3]
    p["legR"] = [stride * s, max(0.0, math.sin(ph - math.pi / 2)) * stride * 1.3]
    p["armL"] = [arm_swing * s, 0.12, -0.5 - arm_swing * 0.8]
    p["armR"] = [-arm_swing * s, -0.12, -0.5 - arm_swing * 0.8]
    p["rootY"] = abs(math.cos(ph)) * 0.05 * stride
    p["lean"] = lean
    p["headPitch"] = -lean * 0.5
    return p


def pose_at(action: str, t: float) -> dict:  # noqa: C901 - one case per action, as in poses.ts
    """Body pose at t seconds into an action: a straight port of poseAt in remotion/src/poses.ts."""
    p = _base()
    sin = math.sin
    if action == "idle":
        p["rootY"] = sin(t * 2.2) * 0.008
        p["lean"] = sin(t * 1.1) * 0.03
        p["headYaw"] = sin(t * 0.7) * 0.15
    elif action == "walk":
        p = _gait(t, 0.9, 0.45, 0.4, 0.05)
    elif action == "run":
        p = _gait(t, 1.5, 0.85, 0.9, 0.22)
    elif action == "point":
        up = _ease(t / 0.25)
        p["armR"] = [-1.55 * up, -0.1, -0.1]
        p["lean"] = 0.06 * up
        p["headPitch"] = -0.05
        p["rootY"] = sin(t * 6) * 0.01
    elif action == "shock":
        k = _ease(t / 0.18)
        shake = sin(t * 40) * 0.03 * max(0.0, 1 - t)
        p["armL"] = [-0.4 * k, 2.1 * k, -0.9 * k]
        p["armR"] = [-0.4 * k, -2.1 * k, -0.9 * k]
        p["lean"] = -0.18 * k + shake
        p["headPitch"] = -0.25 * k
        p["rootY"] = sin(min(t, 0.3) / 0.3 * math.pi) * 0.12
    elif action == "fall":
        k = _ease(t / 0.7)
        flail = sin(t * 18) * 0.3 * (1 - k)
        p["rootPitch"] = -1.45 * k
        p["armL"] = [-1.2 * k, 1.4 * k + flail, -0.4]
        p["armR"] = [-1.2 * k, -1.4 * k - flail, -0.4]
        p["legL"] = [-0.5 * k, 0.6 * k]
        p["legR"] = [-0.2 * k, 0.3 * k]
        p["headPitch"] = 0.3 * k
    elif action == "celebrate":
        j = abs(sin(t * math.pi * 1.8))
        p["rootY"] = j * 0.28
        p["armL"] = [-0.2, 2.6 + sin(t * 9) * 0.2, -0.2]
        p["armR"] = [-0.2, -2.6 - sin(t * 9) * 0.2, -0.2]
        p["legL"] = [-0.3 * j, 0.7 * j]
        p["legR"] = [-0.3 * j, 0.7 * j]
        p["headPitch"] = -0.2
    elif action == "think":
        p["armR"] = [-1.9, -0.35, -2.2]
        p["armL"] = [-0.6, 0.3, -1.6]
        p["headPitch"] = -0.12
        p["headYaw"] = 0.25 + sin(t * 1.5) * 0.08
        p["lean"] = sin(t * 1.2) * 0.03
    elif action == "wave":
        p["armR"] = [-0.2, -2.5, -0.6 + sin(t * 10) * 0.5]
        p["headYaw"] = -0.1
        p["rootY"] = sin(t * 5) * 0.01
    elif action == "sad":
        p["lean"] = 0.25
        p["headPitch"] = 0.55
        p["armL"] = [0.1, 0.05, -0.05]
        p["armR"] = [0.1, -0.05, -0.05]
        p["rootY"] = -0.03 + sin(t * 1.3) * 0.006
    else:
        raise ValueError(f"unknown action {action!r}")
    return p


def face_at(action: str, chunks: list, frame_in_beat: int, frame: int, talks: bool = True) -> dict:
    """Mouth shape (lip-synced to the caption words when this character `talks`), brows, eye
    size and blink for one frame. `frame` only times the blinks (offset it per character)."""
    mouth, brow_up, brow_tilt, eye = EXPRESSIONS[action]
    talking = talks and any(
        w["from"] <= frame_in_beat < w["to"] and (frame_in_beat - w["from"]) // 3 % 2 == 0
        for chunk in chunks
        for w in chunk
    )
    if talking and mouth in ("smile", "flat", "frown"):
        mouth = "talk"
    blink = frame % BLINK_EVERY < BLINK_FRAMES and action not in ("shock", "fall")
    return {
        "mouth": mouth,
        "brow_up": brow_up,
        "brow_tilt": brow_tilt,
        "eye": 0.12 if blink else eye,
    }


def segment_index(items: list[dict], frame: int) -> int:
    for i, item in enumerate(items):
        if item["from"] <= frame < item["from"] + item["duration"]:
            return i
    return len(items) - 1


def build_plan(tl: dict) -> dict:
    """Everything blender_scene.py needs, with no further story logic on the Blender side."""
    if tl.get("style", "3d") != "3d":
        raise ValueError("the Blender renderer draws the 3d style only")
    fps, total = tl["fps"], tl["durationInFrames"]
    portrait = tl["height"] > tl["width"]
    cast_order = {name: i for i, name in enumerate(tl["cast"])}
    frames = []
    for f in range(total):
        cut = tl["cuts"][segment_index(tl["cuts"], f)]
        beat = tl["beats"][cut["beat"]]
        t_beat = (f - beat["from"]) / fps
        grounded = beat["action"] == "fall" and t_beat > 0.5
        cut = {**cut, "camera": CAMERA_FALLBACK.get(cut["camera"], cut["camera"])}
        cam = camera_at(cut, f - cut["from"], fps, portrait, grounded)
        cam["scroll"] = SPEED.get(beat["action"], 0.0) * t_beat
        cam["actors"] = {
            a["name"]: {
                "loc": to_blender(tuple(a["pos"])),
                "yaw": a["yaw"],
                "pose": pose_at(a["action"], t_beat),
                "face": face_at(
                    a["action"],
                    beat["chunks"],
                    f - beat["from"],
                    f + 31 * cast_order[a["name"]],  # blinks out of step between characters
                    a["talks"],
                ),
            }
            for a in beat["actors"]
        }
        frames.append(cam)
    beats = []
    for b in tl["beats"]:
        # companions stand in the first spots, so props take the ones after them; with nobody
        # in the shot the first prop takes the middle
        slots = (
            PROP_SLOTS[len(b["actors"]) - 1 :] if b["actors"] else [(0.0, 0.0, 0.0), *PROP_SLOTS]
        )
        beats.append(
            {
                "from": b["from"],
                "duration": b["duration"],
                "setting": SET_FALLBACK.get(b["setting"], b["setting"]),
                "action": b["action"],
                "props": [
                    {"kind": kind, "at": to_blender(at)}
                    for kind, at in zip(b["props"], slots)  # noqa: B905 - extra props are dropped
                ],
            }
        )
    return {
        "fps": fps,
        "width": tl["width"],
        "height": tl["height"],
        "frames": total,
        "palette": tl["palette"],
        "cast": tl["cast"],
        "settings": sorted({SET_FALLBACK.get(b["setting"], b["setting"]) for b in tl["beats"]}),
        "beats": beats,
        "camera": frames,
    }
