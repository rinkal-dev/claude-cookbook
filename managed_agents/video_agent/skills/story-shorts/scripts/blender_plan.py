"""Turn a story timeline into a frame-by-frame plan for the Blender renderer (pure Python, no bpy).

The plan mirrors the Remotion renderer (remotion/src/CameraRig.tsx, Figure.tsx, World.tsx) so a
Blender render cuts, frames and moves the same way: same camera presets, punch-in, handheld
shake, world scroll for walk/run, and the same props around the character. Coordinates are
returned in Blender's frame (Z up, the character at the origin facing -Y, toward the camera).
"""

from __future__ import annotations

import math

# Character animations (RobotExpressive, CC0) for each story action, and whether they loop.
ACTION_CLIPS = {
    "idle": ("Idle", True),
    "walk": ("Walking", True),
    "run": ("Running", True),
    "point": ("ThumbsUp", False),
    "shock": ("No", False),
    "fall": ("Death", False),
    "celebrate": ("Dance", True),
    "think": ("Idle", True),
    "wave": ("Wave", False),
    "sad": ("Sitting", False),
}
SPEED = {"walk": 1.4, "run": 5.0}  # world scroll, metres per second (as in poses.ts)
PROP_SLOTS = [(1.25, 0.0, 0.35), (-1.25, 0.0, 0.35), (2.2, 0.0, -1.2), (-2.2, 0.0, -1.2)]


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
    frames = []
    for f in range(total):
        cut = tl["cuts"][segment_index(tl["cuts"], f)]
        beat = tl["beats"][cut["beat"]]
        t_beat = (f - beat["from"]) / fps
        grounded = beat["action"] == "fall" and t_beat > 0.5
        cam = camera_at(cut, f - cut["from"], fps, portrait, grounded)
        cam["scroll"] = SPEED.get(beat["action"], 0.0) * t_beat
        frames.append(cam)
    beats = []
    for b in tl["beats"]:
        clip, loop = ACTION_CLIPS[b["action"]]
        beats.append(
            {
                "from": b["from"],
                "duration": b["duration"],
                "setting": b["setting"],
                "action": b["action"],
                "clip": clip,
                "loop": loop,
                "props": [
                    {"kind": kind, "at": to_blender(PROP_SLOTS[i])}
                    for i, kind in enumerate(b["props"][: len(PROP_SLOTS)])
                ],
            }
        )
    return {
        "fps": fps,
        "width": tl["width"],
        "height": tl["height"],
        "frames": total,
        "palette": tl["palette"],
        "settings": sorted({b["setting"] for b in tl["beats"]}),
        "beats": beats,
        "camera": frames,
    }
