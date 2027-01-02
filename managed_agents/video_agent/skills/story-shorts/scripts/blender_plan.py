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
# Cameras the short-mode rig does not have: the nearest it has (documentary has its own moves).
SET_FALLBACK: dict[str, str] = {}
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


# Documentary moves: (start, end) camera offsets from the subject's eye line (three.js coords,
# y relative to it) and the vertical fov. The move runs over the whole shot, so a shot that spans
# several lines keeps moving. DOC_AIM: how far below the eye line the camera aims (a character's
# body is framed in the wide shots; a prop is looked at directly).
DOC_MOVES = {
    "wide": (([-1.0, 0.2, 5.0], [0.9, 0.1, 4.4]), 40),  # lateral dolly
    "push": (([0.0, 0.05, 5.0], [0.0, 0.0, 2.8]), 38),  # slow push-in
    "close": (([0.55, 0.1, 2.7], [0.15, 0.08, 2.05]), 35),
    "low": (([1.3, -1.1, 3.8], [0.6, -0.95, 2.9]), 45),
    "high": (([0.6, 4.1, 5.2], [0.3, 1.8, 4.3]), 40),  # crane down
    "insert": (([0.35, 0.15, 1.5], [0.1, 0.05, 0.95]), 34),
    "reveal": (([0.0, 0.0, 1.2], [0.0, 0.1, 5.6]), 40),  # pull back from close
}
DOC_ORBIT = {"orbit": (0.75, -0.45, 4.3), "side": (1.25, 0.85, 4.2)}  # angle from, to, radius
DOC_AIM = {"wide": 0.45, "push": 0.3, "close": 0.05, "low": 0.2, "high": 0.5, "insert": 0.0,
           "reveal": 0.2, "orbit": 0.35, "side": 0.35}  # fmt: skip
PROP_EYE = {"seal": 1.6, "bug": 1.45, "waves": 1.6, "transmitter": 1.05, "trophy": 0.8}


FULL_MOVE = 8.0  # seconds: a shot this long makes the whole move; shorter shots move less


def doc_camera_at(
    camera: str,
    u: float,
    t: float,
    portrait: bool,
    subject: list[float],
    eye: float,
    body: bool,
    shot_secs: float = FULL_MOVE,
) -> dict:
    """A documentary camera `u` (0-1, eased) through its shot: position, target, fov.
    subject = what the shot is about (three.js coords, on the floor); eye = its eye line in metres;
    body = a character (framed with its body) rather than a prop. The move's length scales with
    the shot's, so the camera always drifts slowly."""
    far = 1.12 if portrait else 1.0
    e = _ease(u) * min(1.0, shot_secs / FULL_MOVE)
    sx, _, sz = subject
    if camera in DOC_ORBIT:
        a0, a1, r = DOC_ORBIT[camera]
        a = a0 + (a1 - a0) * e
        pos = [sx + math.sin(a) * r * far, eye, sz + math.cos(a) * r * far]
        fov = 38
    else:
        (p0, p1), fov = DOC_MOVES[camera]
        off = [p0[i] + (p1[i] - p0[i]) * e for i in range(3)]
        pos = [sx + off[0], max(0.25, eye + off[1]), sz + off[2] * far]
    look_y = eye - DOC_AIM[camera] * (1.0 if body else 0.3)
    if portrait and camera != "insert":
        look_y -= 0.3  # subject in the upper half, subtitles below
    target = [sx, look_y, sz]
    drift = [math.sin(t * 0.9) * 0.02, math.sin(t * 0.7 + 1.0) * 0.012, 0.0]  # a breathing rig
    pos = [pos[i] + drift[i] for i in range(3)]
    return {"loc": to_blender(tuple(pos)), "target": to_blender(tuple(target)), "fov": fov}


def gesture(p: dict, t: float, w: float) -> dict:
    """Talking hands over a pose, weight w (0-1): the right forearm beats with the words."""
    if w <= 0:
        return p
    p = {k: (list(v) if isinstance(v, list) else v) for k, v in p.items()}
    beat = math.sin(t * 5.3) * 0.22 + math.sin(t * 2.1) * 0.1
    p["armR"] = [
        p["armR"][0] * (1 - w) + (-0.75 + beat) * w,
        p["armR"][1] * (1 - w) + (-0.3) * w,
        p["armR"][2] * (1 - w) + (-1.1 - beat * 0.6) * w,
    ]
    p["armL"][0] = p["armL"][0] * (1 - w) + (-0.2 + beat * 0.3) * w
    p["headPitch"] += math.sin(t * 3.1) * 0.05 * w
    return p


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


def _shot_spans(cuts: list[dict]) -> dict[int, tuple[int, int]]:
    """shot_start -> (start, end) frame of each shot (a shot may span several beats)."""
    spans: dict[int, tuple[int, int]] = {}
    for c in cuts:
        a, b = spans.get(c["shot_start"], (c["shot_start"], 0))
        spans[c["shot_start"]] = (a, max(b, c["from"] + c["duration"]))
    return spans


def _talk_weight(chunks: list, f: int, ramp: int = 6) -> float:
    """1 while the words are spoken, easing in and out over `ramp` frames."""
    words = [w for c in chunks for w in c]
    if not words:
        return 0.0
    a, b = words[0]["from"], words[-1]["to"]
    return max(0.0, min(1.0, (f - a + ramp) / ramp, (b - f) / ramp))


def _look_at(me: dict, speaker: dict | None) -> float:
    """Head yaw (on top of the body's yaw) that turns `me` toward the speaker."""
    if speaker is None or speaker is me:
        return 0.0
    dx, dz = speaker["pos"][0] - me["pos"][0], speaker["pos"][2] - me["pos"][2]
    want = math.atan2(dx, dz if abs(dz) > 0.2 else 0.2)
    return max(-0.9, min(0.9, want - me["yaw"]))


def _card_at(actor: dict, f_beat: int) -> str | None:
    for a, b, key in actor.get("states", []):
        if a <= f_beat < b:
            return key
    return None


def place_props(kinds: list[str], slots: list) -> list[dict]:
    """Each prop takes the next free spot (extra props are dropped); waves spread from the seal,
    so they share its spot (as in remotion/src/Props.tsx)."""
    free = iter(slots)
    placed: list[dict] = []
    for kind in kinds:
        if kind == "waves":
            continue
        at = next(free, None)
        if at is not None:
            placed.append({"kind": kind, "at": to_blender(at)})
    if "waves" in kinds:
        seal = next((p["at"] for p in placed if p["kind"] == "seal"), None)
        at = seal or (to_blender(next(free)) if len(placed) < len(slots) else None)
        if at is not None:
            placed.append({"kind": "waves", "at": at})
    return placed


def build_plan(tl: dict) -> dict:
    """Everything blender_scene.py needs, with no further story logic on the Blender side."""
    if tl.get("style", "3d") != "3d":
        raise ValueError("the Blender renderer draws the 3d style only")
    fps, total = tl["fps"], tl["durationInFrames"]
    portrait = tl["height"] > tl["width"]
    doc = tl.get("mode") == "documentary"
    spans = _shot_spans(tl["cuts"])
    cast_order = {name: i for i, name in enumerate(tl["cast"])}
    frames = []
    for f in range(total):
        cut = tl["cuts"][segment_index(tl["cuts"], f)]
        beat = tl["beats"][cut["beat"]]
        t_beat = (f - beat["from"]) / fps
        grounded = beat["action"] == "fall" and t_beat > 0.5
        if doc:
            a, b = spans[cut["shot_start"]]
            who = beat["actors"][0] if beat["actors"] else None
            subject = list(who["pos"]) if who else [0.0, 0.0, 0.0]
            if who:
                eye = 0.9 * tl["cast"].get(who["name"], {}).get("height", 1.6)
            else:
                eye = PROP_EYE.get(beat["props"][0] if beat["props"] else "", 0.8)
            if grounded:
                eye = 0.5
            cam = doc_camera_at(
                cut["camera"], (f - a) / max(1, b - a - 1), (f - a) / fps, portrait, subject, eye,
                who is not None, (b - a) / fps,
            )  # fmt: skip
        else:
            cut = {**cut, "camera": CAMERA_FALLBACK.get(cut["camera"], cut["camera"])}
            cam = camera_at(cut, f - cut["from"], fps, portrait, grounded)
        cam["scroll"] = SPEED.get(beat["action"], 0.0) * t_beat
        speaker = next((x for x in beat["actors"] if x["talks"]), None)
        actors = {}
        for x in beat["actors"]:
            pose = pose_at(x["action"], t_beat)
            if x["talks"] and x["action"] in ("idle", "think", "sad"):
                pose = gesture(pose, t_beat, _talk_weight(beat["chunks"], f - beat["from"]))
            elif doc and speaker is not None and x is not speaker:
                pose["headYaw"] = _look_at(x, speaker)
            actors[x["name"]] = {
                "loc": to_blender(tuple(x["pos"])),
                "yaw": x["yaw"],
                "pose": pose,
                "face": face_at(
                    x["action"],
                    beat["chunks"],
                    f - beat["from"],
                    f + 31 * cast_order[x["name"]],  # blinks out of step between characters
                    x["talks"],
                ),
                "card": _card_at(x, f - beat["from"]),
            }
        cam["actors"] = actors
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
                "mood": b.get("mood", "neutral"),
                "props": place_props(b["props"], slots),
            }
        )
    return {
        "fps": fps,
        "mode": "documentary" if doc else "short",
        "width": tl["width"],
        "height": tl["height"],
        "frames": total,
        "palette": tl["palette"],
        "cast": tl["cast"],
        "settings": sorted({SET_FALLBACK.get(b["setting"], b["setting"]) for b in tl["beats"]}),
        "beats": beats,
        "camera": frames,
    }
