#!/usr/bin/env python3
"""Turn a story script (JSON) into a narrated, captioned, 3D-animated short.

    python3 make_short.py story.json                      # -> /mnt/session/outputs/<title>.mp4
    python3 make_short.py story.json --out ./short.mp4
    python3 make_short.py story.json --check              # validate only, no rendering

Steps: validate -> narrate each beat -> time captions and cuts -> generate
sound effects (ffmpeg) -> render with Remotion (scripts/../remotion).

Voice: ElevenLabs when a key is found (ELEVENLABS_API_KEY, or the first line of
~/.elevenlabs_api_key), otherwise the local Piper voice. Force one with --voice elevenlabs|piper.
ELEVENLABS_VOICE_ID and ELEVENLABS_MODEL pick the voice and model.

Engine: three.js in Remotion by default (fast). --engine blender renders the 3D scenes in Blender
(Eevee: real lighting, a 3D cartoon character in the Ricks Clips style with expressions and
lip-sync; slower) and Remotion adds captions and audio. BLENDER points at the Blender binary.
"""

from __future__ import annotations

import argparse
import array
import base64
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
import wave
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent
REMOTION_DIR = SKILL_DIR / "remotion"
sys.path.insert(0, str(Path(__file__).resolve().parent))
import blender_plan  # noqa: E402 - sibling module, pure Python

BLENDER_APP = Path("/Applications/Blender.app/Contents/MacOS/Blender")
DEFAULT_MODEL = Path.home() / ".cache" / "story-shorts" / "voices" / "en_US-amy-medium.onnx"
ELEVENLABS_TTS_URL = "https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
ELEVENLABS_VOICE = "JBFqnCBsd6RMkjVDRZzb"  # same default voice as the RicksClips kit
ELEVENLABS_MODEL = "eleven_v3"  # expressive: reads [audio tags] such as [whispers]

STYLES = ("3d", "stick")
SETTINGS = ("city", "room", "nature", "space", "stage", "void", "office", "lab")
ACTIONS = ("idle", "walk", "run", "point", "shock", "fall", "celebrate", "think", "wave", "sad")
CAMERAS = ("wide", "close", "low", "high", "orbit", "side", "push", "insert", "reveal")
PROPS = ("ball", "box", "tree", "house", "car", "phone", "money", "trophy", "rocket")
PROPS += ("seal", "transmitter", "bug", "waves")  # documentary library (the-thing.json)
MODES = ("short", "documentary")  # short: fast cuts and punchy captions; documentary: calm
MOODS = ("neutral", "mysterious", "curious", "suspense", "wonder")
MAX_BEATS, MAX_WORDS, MAX_LINE_WORDS = 60, 600, 22
FACE_KEY = re.compile(
    r"^(k:)?[A-Za-z][A-Za-z0-9_]{0,31}$"
)  # a RicksClips face: meme or k:<kit face>
SFX = ("whoosh", "hit", "pop", "ding", "riser", "boom", "none")
FORMATS = {"vertical": (1080, 1920), "landscape": (1920, 1080), "square": (1080, 1080)}

FPS = 30
GAP_FRAMES = 4  # silence between narration lines: short, so it stays punchy
MIN_BEAT_FRAMES = 24
CUT_ORDER = ("close", "wide", "low", "orbit", "side", "push", "high")
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")

# Cast library: one JSON file per character, reused across stories (see SKILL.md).
CAST_DIR = SKILL_DIR / "cast"
CAST_NAME = re.compile(r"^[a-z][a-z0-9_-]{0,31}$")
BODIES = ("thin", "standard", "fat")
NARRATOR = "narrator"
MAX_CAST, MAX_WITH = 6, 2
HERO = "hero"  # the single character of a script without a cast
PUPPET = re.compile(r"^(cast|form):[a-z][a-zA-Z0-9_/]*$")  # a RicksClips character
WITH_SPOTS = ([1.3, 0.0, -0.25], [-1.3, 0.0, -0.25])  # three.js coords, beside `who`
REACTIONS = {"shock": "shock", "fall": "shock", "celebrate": "celebrate", "sad": "sad"}


def look_problems(name: str, look: dict) -> list[str]:
    """What is wrong with one cast file (empty list = fine)."""
    errs = []
    if not CAST_NAME.match(name):
        errs.append(f"cast {name!r}: names are lowercase letters, digits, - or _")
    if look.get("name") != name:
        errs.append(f"cast {name!r}: `name` must match the file name")
    kit = "puppet" in look or "build" in look  # a RicksClips character (drawn cards)
    if "puppet" in look and not PUPPET.match(str(look["puppet"])):
        errs.append(f"cast {name!r}: `puppet` must be cast:<name> or form:<name> (RicksClips)")
    if "build" in look and not isinstance(look["build"], dict):
        errs.append(
            f"cast {name!r}: `build` must be an object of RicksClips parts (outfit, hair, ...)"
        )
    if (not kit or "shirt" in look) and not HEX.match(str(look.get("shirt", ""))):
        errs.append(f"cast {name!r}: `shirt` must be a #rrggbb colour (or give `puppet`/`build`)")
    if look.get("hair") is not None and not HEX.match(str(look["hair"])):
        errs.append(f"cast {name!r}: `hair` must be a #rrggbb colour or null (bald)")
    if look.get("body", "standard") not in BODIES:
        errs.append(f"cast {name!r}: `body` must be one of {BODIES}")
    height = look.get("height", 1.6)
    if not isinstance(height, (int, float)) or not 1.2 <= height <= 2.0:
        errs.append(f"cast {name!r}: `height` must be 1.2-2.0 (metres)")
    if "voice" in look and not str(look["voice"]).strip():
        errs.append(f"cast {name!r}: `voice` must be an ElevenLabs voice id (or leave it out)")
    return errs


def load_cast_library(cast_dir: Path = CAST_DIR) -> dict[str, dict]:
    """Every character in the cast folder, by name; exits listing every bad file."""
    lib, errs = {}, []
    for path in sorted(cast_dir.glob("*.json")):
        try:
            look = json.loads(path.read_text())
        except json.JSONDecodeError as err:
            errs.append(f"{path.name}: not valid JSON ({err})")
            continue
        errs += look_problems(path.stem, look)
        lib[path.stem] = look
    if errs:
        sys.exit("Fix the cast library:\n- " + "\n- ".join(errs))
    return lib


def cast_problems(script: dict, cast_lib: dict[str, dict]) -> list[str]:
    """Rules for `cast` and each beat's `who` / `with` / `speaker`."""
    cast = script.get("cast")
    beats = script["beats"]
    documentary = script.get("mode") == "documentary"
    if cast is None:
        if any(k in b for b in beats for k in ("who", "with", "speaker")):
            return ["`who`/`with`/`speaker` need a top-level `cast` list"]
        return []
    if not isinstance(cast, list) or not 1 <= len(cast) <= MAX_CAST or len(set(cast)) != len(cast):
        return [f"`cast` must list 1-{MAX_CAST} different character names"]
    errs = [
        f"`cast`: no character {n!r} in the cast library ({', '.join(sorted(cast_lib)) or 'empty'})"
        for n in cast
        if n not in cast_lib
    ]
    for i, b in enumerate(beats, 1):
        who, others = b.get("who"), b.get("with", [])
        speaker = b.get("speaker", NARRATOR)
        if who is None and documentary:  # a shot of the set or a prop: nobody on screen
            if others or speaker != NARRATOR or b.get("faces"):
                errs.append(f"beat {i}: `with`, `speaker` and `faces` need a `who`")
            continue
        if who not in cast:
            errs.append(f"beat {i}: `who` must be one of the cast {cast}")
        if not isinstance(others, list) or len(others) > MAX_WITH:
            errs.append(f"beat {i}: `with` lists at most {MAX_WITH} other characters")
            continue
        if any(o not in cast for o in others) or who in others or len(set(others)) != len(others):
            errs.append(f"beat {i}: `with` must be other cast members, each once, not `who`")
        if speaker != NARRATOR and speaker not in [who, *others]:
            errs.append(f"beat {i}: `speaker` must be {NARRATOR!r} or a character in the shot")
        if len(others) + len(b.get("props", [])) > 4:
            errs.append(f"beat {i}: `with` + `props` share 4 spots; use fewer")
        faces = b.get("faces", {})
        if not isinstance(faces, dict) or any(
            n not in [who, *others] or not FACE_KEY.match(str(f)) for n, f in faces.items()
        ):
            errs.append(f"beat {i}: `faces` maps characters in the shot to RicksClips face names")
    return errs


def validate(script: dict, cast_lib: dict[str, dict] | None = None) -> list[str]:
    """Return every problem with the script (empty list = valid). cast_lib: the cast library
    (loaded from CAST_DIR when the script has a cast and none is given)."""
    errors: list[str] = []
    beats = script.get("beats")
    if not isinstance(beats, list) or not 3 <= len(beats) <= MAX_BEATS:
        return [f"`beats` must be a list of 3-{MAX_BEATS} beats"]
    if not str(script.get("title", "")).strip():
        errors.append("`title` is required")
    if script.get("style", "3d") not in STYLES:
        errors.append(f"`style` must be one of {STYLES}")
    if script.get("mode", "short") not in MODES:
        errors.append(f"`mode` must be one of {MODES}")
    if script.get("format", "vertical") not in FORMATS:
        errors.append(f"`format` must be one of {tuple(FORMATS)}")
    for key, value in (script.get("palette") or {}).items():
        if key not in ("bg", "accent", "kit") or not HEX.match(str(value)):
            errors.append(f"palette.{key} must be one of bg/accent/kit with a #rrggbb colour")
    total_words = 0
    for i, b in enumerate(beats, 1):
        where = f"beat {i}"
        line = str(b.get("line", "")).strip()
        words = len(line.split())
        total_words += words
        if not line:
            errors.append(f"{where}: `line` (the narration) is required")
        elif words > MAX_LINE_WORDS:
            errors.append(
                f"{where}: line has {words} words; keep it to {MAX_LINE_WORDS} (split the beat)"
            )
        pause = b.get("pause_after", 0)
        if isinstance(pause, bool) or not isinstance(pause, (int, float)) or not 0 <= pause <= 5:
            errors.append(f"{where}: `pause_after` must be 0-5 seconds")
        if not isinstance(b.get("delivery", ""), str):
            errors.append(f"{where}: `delivery` must be text (a note for the voice)")
        if b.get("mood", "neutral") not in MOODS:
            errors.append(f"{where}: `mood` must be one of {MOODS}")
        for key, allowed in (
            ("setting", SETTINGS),
            ("action", ACTIONS),
            ("camera", CAMERAS),
            ("sfx", SFX),
        ):
            if key in b and b[key] not in allowed:
                errors.append(f"{where}: `{key}` {b[key]!r} not in {allowed}")
        for prop in b.get("props", []):
            if prop not in PROPS:
                errors.append(f"{where}: prop {prop!r} not in {PROPS}")
        if len(b.get("props", [])) > 4:
            errors.append(f"{where}: at most 4 props")
    if total_words > MAX_WORDS:
        errors.append(f"narration has {total_words} words; keep it to {MAX_WORDS} (~3 min)")
    if script.get("cast") is not None and cast_lib is None:
        cast_lib = load_cast_library()
    return errors + cast_problems(script, cast_lib or {})


def beat_actors(script: dict, beat: dict) -> list[dict]:
    """Who stands where in a beat (three.js coords), what they do and whether they lip-sync."""
    if script.get("cast") is None:  # one character, who speaks every line (as before casts)
        return [{"name": HERO, "pos": [0, 0, 0], "yaw": 0, "action": beat["action"], "talks": True}]
    if beat.get("who") is None:
        return []  # documentary shot of the set or a prop: nobody on screen
    speaker = beat.get("speaker", NARRATOR)
    actors = [
        {
            "name": beat["who"],
            "pos": [0, 0, 0],
            "yaw": 0,
            "action": beat["action"],
            "talks": speaker == beat["who"],
        }
    ]
    for name, spot in zip(beat.get("with", []), WITH_SPOTS):  # noqa: B905
        actors.append(
            {
                "name": name,
                "pos": spot,
                "yaw": -0.5 if spot[0] > 0 else 0.5,
                "action": REACTIONS.get(beat["action"], "idle"),
                "talks": speaker == name,
            }
        )
    for a in actors:
        if a["name"] in beat.get("faces", {}):
            a["face"] = beat["faces"][a["name"]]
    return actors


def cast_looks(script: dict, palette: dict, cast_lib: dict[str, dict]) -> dict[str, dict]:
    if script.get("cast") is None:
        return {
            HERO: {"shirt": palette["kit"], "hair": "#4a2f1d", "body": "standard", "height": 1.6}
        }
    keys = ("shirt", "hair", "body", "height")
    looks = {}
    for n in script["cast"]:
        entry = cast_lib[n]
        look = {k: entry.get(k, d) for k, d in zip(keys, ("#8a8f98", None, "standard", 1.6))}  # noqa: B905
        for k in ("puppet", "build"):  # a RicksClips character: drawn as cards
            if k in entry:
                look[k] = entry[k]
        looks[n] = look
    return looks


# RicksClips faces and poses per action (faces can be set per beat with `faces`).
FACE_FOR_ACTION = {
    "idle": "k:standard", "walk": "k:standard", "run": "k:standard", "point": "k:open",
    "shock": "k:surprised", "fall": "jawdrop", "celebrate": "k:happy", "think": "k:smirk",
    "wave": "k:happy", "sad": "k:sad",
}  # fmt: skip
POSE_FOR_ACTION = {
    "idle": "stand", "point": "point_out", "shock": "flinch", "fall": "crouch_low",
    "celebrate": "cheer", "think": "finger_up", "wave": "point_up", "sad": "stand",
}  # fmt: skip
BLINK_EVERY, BLINK_FRAMES = 97, 3  # frames between blinks, frames with the eyes closed
TALK_CYCLE = ("AI", "E", "O", "MBP", "E", "AI", "rest")  # lip-sync without timings (Piper)
DOC_GAP = 0.3  # documentary: seconds of silence after a line with no written pause
DOC_CUT_ORDER = ("wide", "push", "close", "side", "low", "high")
DOC_MAX_SHOT = 12  # seconds: a documentary shot longer than this cuts to another angle
MOOD_WORDS = (
    ("suspense", ("suspense", "serious", "tense", "slower", "dramatic")),
    ("wonder", ("wonder", "amaz", "fascinat", "awe")),
    ("mysterious", ("myster", "quiet", "whisper", "lower your voice")),
    ("curious", ("curious", "conversational", "storytelling", "explan")),
)


def mood_for(beat: dict) -> str:
    """The beat's `mood`, else one read from its delivery note, else neutral."""
    if beat.get("mood"):
        return beat["mood"]
    note = str(beat.get("delivery", "")).lower()
    return next((m for m, words in MOOD_WORDS if any(w in note for w in words)), "neutral")


def actor_states(
    actor: dict, n: int, beat_from: int, order: int, words: list, lip: list | None
) -> list[dict]:
    """Per-frame RicksClips card states of one actor in one beat (frames relative to the beat),
    as a list of {"from", "to", "state"} runs."""
    name, action = actor["name"], actor["action"]
    face = actor.get("face") or FACE_FOR_ACTION.get(action, "k:standard")
    mouths: list = [None] * n
    if actor["talks"]:
        if lip:
            for a, b, v in lip:
                for f in range(max(0, a), min(n, b)):
                    mouths[f] = v
        else:  # no timings: cycle mouth shapes through each word
            for a, b in words:
                for f in range(a, min(n, b)):
                    mouths[f] = TALK_CYCLE[((f - a) // 3) % len(TALK_CYCLE)]
    runs: list[dict] = []
    for f in range(n):
        g = beat_from + f + 31 * order  # absolute frame, staggered per character
        blink = None
        if mouths[f] is None and (face.startswith("k:") or face == "standard"):
            blink = "closed" if g % BLINK_EVERY < BLINK_FRAMES else None
        pose = POSE_FOR_ACTION.get(action, "stand")
        if action in ("walk", "run"):
            pose = "walk0" if (g // (4 if action == "run" else 7)) % 2 else "walk1"
        st = {"who": name, "face": face, "mouth": mouths[f], "blink": blink, "pose": pose}
        if runs and runs[-1]["state"] == st:
            runs[-1]["to"] = f + 1
        else:
            runs.append({"from": f, "to": f + 1, "state": st})
    return runs


def card_key(st: dict) -> str:
    return "-".join(
        re.sub(r"[^A-Za-z0-9]", "_", str(st[k] or "x"))
        for k in ("who", "face", "mouth", "blink", "pose")
    )


def word_spans(words: list[str], n_frames: int, lead: int = 3, tail: int = 6) -> list[tuple]:
    """Spread words over the spoken part of a line, weighted by length (TTS gives no timings)."""
    usable = max(len(words), n_frames - lead - tail)
    weights = [len(w) + 2 for w in words]
    total = sum(weights)
    spans, cursor = [], float(lead)
    for w in weights:
        start = cursor
        cursor += usable * w / total
        spans.append((round(start), max(round(start) + 1, round(cursor))))
    return spans


def caption_chunks(line: str, n_frames: int, emphasis: list[str]) -> list[list[dict]]:
    """Group words 1-3 at a time, breaking after punctuation, for one-glance captions."""
    words = line.split()
    marked = {re.sub(r"\W", "", e).lower() for e in emphasis}
    items = [
        {"text": w, "from": a, "to": b, "emphasis": re.sub(r"\W", "", w).lower() in marked}
        for w, (a, b) in zip(words, word_spans(words, n_frames))  # noqa: B905 - runs on py<3.10 too
    ]
    chunks: list[list[dict]] = [[]]
    for item in items:
        chunks[-1].append(item)
        if len(chunks[-1]) == 3 or item["text"][-1] in ".,!?;:":
            chunks.append([])
    chunks = [c for c in chunks if c]
    chunks[-1][-1]["to"] = n_frames  # hold the last chunk until the beat ends
    return chunks


def build_timeline(
    script: dict,
    durations: list[float],
    audio: list[str],
    sfx: dict[str, str],
    cast_lib: dict[str, dict] | None = None,
    lipsync: list | None = None,
) -> dict:
    """Frame-accurate timeline for the Remotion Story composition (pure: no I/O).
    lipsync: per beat, visemes() runs of the spoken line (None = estimate from the words)."""
    width, height = FORMATS[script.get("format", "vertical")]
    palette = {"bg": "#20232a", "accent": "#ffd23f", "kit": "#e63946"}
    palette.update(script.get("palette") or {})
    documentary = script.get("mode") == "documentary"
    looks = cast_looks(script, palette, cast_lib or {})
    order = {name: i for i, name in enumerate(looks)}
    beats, cuts, cards, cursor, last_camera, k = [], [], {}, 0, None, 0
    beats_in = script["beats"]
    lipsync = lipsync or [None] * len(beats_in)
    for i, (b, dur) in enumerate(zip(beats_in, durations)):  # noqa: B905
        line = b["line"].strip()
        if documentary:  # the written pause is exact silence after the (trimmed) line
            n = max(1, round((dur + b.get("pause_after", DOC_GAP)) * FPS))
        else:
            n = max(MIN_BEAT_FRAMES, math.ceil(dur * FPS) + GAP_FRAMES)
        if documentary:  # words over the speech only; the sentence stays up through the pause
            speech = max(1, min(n, round(dur * FPS)))
            chunks = [[w for c in caption_chunks(line, speech, b.get("emphasis", [])) for w in c]]
            chunks[0][-1]["to"] = n
        else:
            chunks = caption_chunks(line, n, b.get("emphasis", []))
        actors = beat_actors(script, {**b, "action": b.get("action", "idle")})
        words = [(w["from"], w["to"]) for c in chunks for w in c]
        if documentary:  # the mouth closes when the speech ends, not when the pause does
            words[-1] = (words[-1][0], speech)
        for a in actors:
            look = looks.get(a["name"], {})
            if "puppet" in look or "build" in look:
                runs = actor_states(a, n, cursor, order.get(a["name"], 0), words, lipsync[i])
                a["states"] = []
                for r in runs:
                    key = card_key(r["state"])
                    cards[key] = r["state"]
                    a["states"].append([r["from"], r["to"], key])
        beats.append(
            {
                "from": cursor,
                "duration": n,
                "line": line,
                "setting": b.get("setting", "city"),
                "action": b.get("action", "idle"),
                "mood": mood_for(b),
                "props": b.get("props", []),
                "actors": actors,
                "audio": audio[i],
                "chunks": chunks,
            }
        )
        if documentary:  # long moving shots: a new one only when the scene changes
            prev = cuts[-1] if cuts else None
            same = (
                prev is not None
                and beats[-2]["setting"] == b.get("setting", "city")
                and [a["name"] for a in beats[-2]["actors"]] == [a["name"] for a in actors]
                and (actors or beats[-2]["props"][:1] == b.get("props", [])[:1])  # same subject
                and cursor + n - prev["shot_start"] <= DOC_MAX_SHOT * FPS
            )
            camera = prev["camera"] if same and prev else b.get("camera")
            while camera is None:
                pick = DOC_CUT_ORDER[k % len(DOC_CUT_ORDER)]
                k += 1
                camera = None if pick == last_camera else pick
            if not same and camera == last_camera and b.get("camera") is None:
                camera = DOC_CUT_ORDER[(DOC_CUT_ORDER.index(camera) + 1) % len(DOC_CUT_ORDER)]
            effect = b.get("sfx")
            cuts.append(
                {
                    "from": cursor,
                    "duration": n,
                    "beat": i,
                    "camera": camera,
                    "shot_start": prev["shot_start"] if same else cursor,
                    "sfx": sfx.get(effect) if effect and effect != "none" else None,
                }
            )
            last_camera = camera
            cursor += n
            continue
        # Rapid cuts: a new angle roughly every 1.5 s, never the same angle twice in a row.
        n_cuts = 1 if n < 50 else 2 if n < 95 else 3
        edges = [round(n * j / n_cuts) for j in range(n_cuts + 1)]
        upcoming = beats_in[i + 1].get("camera") if i + 1 < len(beats_in) else None
        for j in range(n_cuts):
            camera = b.get("camera") if j == 0 and b.get("camera") else None  # requested: honoured
            # Automatic angles never repeat the previous cut, nor the next beat's requested angle.
            avoid = {last_camera, upcoming if j == n_cuts - 1 else None}
            while camera is None:
                pick = CUT_ORDER[k % len(CUT_ORDER)]
                k += 1
                camera = None if pick in avoid else pick
            effect = b.get("sfx", "whoosh") if j == 0 else None
            cuts.append(
                {
                    "from": cursor + edges[j],
                    "duration": edges[j + 1] - edges[j],
                    "beat": i,
                    "camera": camera,
                    "shot_start": cursor + edges[j],
                    "sfx": sfx.get(effect) if effect and effect != "none" else None,
                }
            )
            last_camera = camera
        cursor += n
    return {
        "title": script["title"].strip(),
        "style": script.get("style", "3d"),
        "mode": "documentary" if documentary else "short",
        "fps": FPS,
        "width": width,
        "height": height,
        "durationInFrames": cursor,
        "palette": palette,
        "cast": looks,
        "cards": cards,
        "beats": beats,
        "cuts": cuts,
    }


def run(cmd: list[str], **kw) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, check=True, **kw)  # noqa: S603 - fixed argv, no shell


def narrate(text: str, model: Path, out_wav: Path) -> float:
    """Synthesize one line with Piper; return its length in seconds."""
    run(
        [
            sys.executable,
            "-m",
            "piper",
            "-m",
            str(model),
            "-f",
            str(out_wav),
            "--length-scale",
            "0.9",
        ],
        input=text.encode(),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    with wave.open(str(out_wav)) as w:
        return w.getnframes() / w.getframerate()


def elevenlabs_key() -> str:
    """ELEVENLABS_API_KEY, else the first non-empty line of ~/.elevenlabs_api_key, else ''."""
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    key_file = Path.home() / ".elevenlabs_api_key"
    if not key and key_file.is_file():
        key = next((ln.strip() for ln in key_file.read_text().splitlines() if ln.strip()), "")
    return key


TRIM_MARGIN = 0.03  # seconds of room kept around the voice when trimming
SILENCE = 0.006  # peak below this share of full scale counts as silence (about -44 dBFS)
VISEME_NAMES = ("rest", "MBP", "AI", "E", "O", "U", "FV", "L", "WQ", "CDGK")
LETTER_VISEME = {
    **dict.fromkeys("mbp", "MBP"), **dict.fromkeys("fv", "FV"), "o": "O", "u": "U",
    **dict.fromkeys("wq", "WQ"), **dict.fromkeys("ai", "AI"), **dict.fromkeys("ey", "E"),
    "l": "L", **dict.fromkeys("cdgkjnrsthxz", "CDGK"),
}  # fmt: skip


def trim_silence(wav: Path) -> tuple[float, float]:
    """Cut silence at both ends of a 16-bit WAV in place, keeping TRIM_MARGIN around the voice.
    Returns (seconds cut from the start, new length in seconds). A silent file is left alone."""
    with wave.open(str(wav)) as w:
        params, raw = w.getparams(), w.readframes(w.getnframes())
    if params.sampwidth != 2:
        return 0.0, params.nframes / params.framerate
    samples = array.array("h", raw)
    if sys.byteorder == "big":
        samples.byteswap()
    ch, limit = params.nchannels, int(32767 * SILENCE)
    loud = [i // ch for i, v in enumerate(samples) if abs(v) > limit]
    if not loud:
        return 0.0, params.nframes / params.framerate
    margin = int(TRIM_MARGIN * params.framerate)
    first, last = max(0, loud[0] - margin), min(params.nframes, loud[-1] + 1 + margin)
    with wave.open(str(wav), "wb") as w:
        w.setparams(params)
        w.writeframes(raw[first * ch * 2 : last * ch * 2])
    return first / params.framerate, (last - first) / params.framerate


def visemes(alignment: list, fps: int, offset: float = 0.0) -> list[tuple[int, int, str]]:
    """Frame runs [(from, to, viseme)] of RicksClips mouth shapes from per-letter timings
    [(char, start_s, end_s)]; offset = seconds trimmed from the clip start. Runs last >= 2 frames."""
    frames: list[str] = []
    for ch, a, b in alignment:
        f0, f1 = round((a - offset) * fps), round((b - offset) * fps)
        if f1 <= 0:
            continue
        while len(frames) < f1:
            frames.append("rest")
        shape = LETTER_VISEME.get(ch.lower(), "rest")
        for f in range(max(0, f0), f1):
            if shape != "rest" or frames[f] == "rest":
                frames[f] = shape
    runs: list[list] = []
    for f, shape in enumerate(frames):
        if runs and runs[-1][2] == shape:
            runs[-1][1] = f + 1
        else:
            runs.append([f, f + 1, shape])
    merged: list[list] = []
    for run in runs:  # a 1-frame mouth flickers: it joins the shape before it
        if merged and run[1] - run[0] < 2:
            merged[-1][1] = run[1]
        elif merged and merged[-1][1] - merged[-1][0] < 2:
            merged[-1][1:] = run[1:]
        else:
            merged.append(run)
    return [(a, b, v) for a, b, v in merged]


def delivery_tag(delivery: str, model: str) -> str:
    """A short ElevenLabs v3 audio tag from a delivery note ('' for other models)."""
    note = re.sub(r"[\[\]]", "", delivery or "").strip().lower().rstrip(".")
    if not note or not model.startswith("eleven_v3"):
        return ""
    return "[" + re.sub(r"\s*\.\s*", ", ", note)[:80] + "] "


def _elevenlabs_post(url: str, body: dict, key: str, accept: str) -> bytes:
    req = urllib.request.Request(  # noqa: S310 - fixed https URL
        url,
        data=json.dumps(body).encode(),
        headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": accept},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=180) as resp:  # noqa: S310
        return resp.read()


def narrate_elevenlabs(
    text: str, key: str, out_wav: Path, voice_id: str | None = None, delivery: str | None = None
) -> tuple[float, list | None]:
    """Synthesize one line with ElevenLabs, save it as WAV; return (seconds, alignment).
    alignment = [(char, start_s, end_s)] of the spoken text (None when the API gave none).
    voice_id: a character's voice; default = ELEVENLABS_VOICE_ID or the narrator voice.
    delivery: a note for the voice, sent as a v3 audio tag (eleven_v3 models only)."""
    voice = voice_id or os.environ.get("ELEVENLABS_VOICE_ID") or ELEVENLABS_VOICE
    model = os.environ.get("ELEVENLABS_MODEL") or ELEVENLABS_MODEL
    tag = delivery_tag(delivery or "", model)
    base = ELEVENLABS_TTS_URL.format(voice_id=urllib.parse.quote(voice, safe=""))
    query = "?" + urllib.parse.urlencode({"output_format": "mp3_44100_128"})
    body = {
        "text": tag + text,
        "model_id": model,
        "voice_settings": {"stability": 0.5, "similarity_boost": 0.75},
    }
    alignment = None
    try:
        try:
            reply = json.loads(
                _elevenlabs_post(base + "/with-timestamps" + query, body, key, "application/json")
            )
            mp3 = base64.b64decode(reply["audio_base64"])
            al = reply.get("alignment") or {}
            chars = al.get("characters") or []
            if chars:
                rows = list(
                    zip(  # noqa: B905 - runs on Python 3.9 too
                        chars,
                        al["character_start_times_seconds"],
                        al["character_end_times_seconds"],
                    )
                )  # noqa: B905
                if "".join(chars).startswith(tag):  # the tag is not spoken: drop its letters
                    rows = rows[len(tag) :]
                alignment = [(c, float(a), float(b)) for c, a, b in rows]
        except urllib.error.HTTPError as err:
            if err.code not in (400, 404, 422):
                raise
            mp3 = _elevenlabs_post(base + query, body, key, "audio/mpeg")  # no timings: estimate
    except urllib.error.HTTPError as err:
        detail = err.read()[:300].decode("utf-8", "replace")
        sys.exit(f"ElevenLabs error {err.code}: {detail}\n(use --voice piper to render offline)")
    except urllib.error.URLError as err:
        sys.exit(f"Could not reach ElevenLabs: {err.reason} (use --voice piper to render offline)")
    mp3_path = out_wav.with_suffix(".mp3")
    mp3_path.write_bytes(mp3)
    run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3_path), str(out_wav)],
        stdout=subprocess.DEVNULL,
    )
    with wave.open(str(out_wav)) as w:
        return w.getnframes() / w.getframerate(), alignment


def pick_voice(choice: str) -> tuple[str, str]:
    """('elevenlabs', key) or ('piper', ''); exits if ElevenLabs is forced without a key."""
    key = elevenlabs_key() if choice in ("auto", "elevenlabs") else ""
    if choice == "elevenlabs" and not key:
        sys.exit(
            "--voice elevenlabs needs a key: set ELEVENLABS_API_KEY (or put it in .env), "
            "or put it on the first line of ~/.elevenlabs_api_key"
        )
    return ("elevenlabs", key) if key else ("piper", "")


SFX_RECIPES = {
    "whoosh": "anoisesrc=d=0.45:c=pink:a=0.9,highpass=f=500,lowpass=f=5000,"
    "afade=t=in:d=0.18,afade=t=out:st=0.2:d=0.25",
    "hit": "sine=f=55:d=0.4,volume=2.5,afade=t=out:st=0.02:d=0.38",
    "boom": "anoisesrc=d=0.9:c=brown:a=1,lowpass=f=180,volume=3,afade=t=out:st=0.05:d=0.85",
    "pop": "sine=f=900:d=0.09,afade=t=out:st=0.01:d=0.08",
    "ding": "sine=f=1320:d=0.7,afade=t=out:st=0.02:d=0.68",
    "riser": "aevalsrc='0.4*sin(2*PI*(150+900*t*t)*t)':d=1.0,afade=t=in:d=0.8",
}


def make_sfx(dest: Path) -> dict[str, Path]:
    dest.mkdir(parents=True, exist_ok=True)
    out = {}
    for name, graph in SFX_RECIPES.items():
        path = dest / f"{name}.wav"
        if not path.exists():
            run(
                [
                    "ffmpeg",
                    "-y",
                    "-loglevel",
                    "error",
                    "-f",
                    "lavfi",
                    "-i",
                    graph,
                    "-ar",
                    "48000",
                    str(path),
                ]
            )
        out[name] = path
    return out


def render(props: Path, out: Path) -> None:
    gl = "angle" if sys.platform == "darwin" else "swangle"  # swangle: software WebGL, no GPU
    run(
        [
            shutil.which("npx") or "npx",  # full path: on Windows it is npx.cmd
            "remotion",
            "render",
            "src/index.ts",
            "Story",
            str(out),
            f"--props={props}",
            f"--gl={gl}",
            "--codec=h264",
            "--pixel-format=yuv420p",
            "--log=warn",
        ],
        cwd=REMOTION_DIR,
    )


CARDS_JS = Path(__file__).resolve().parent / "cards.mjs"


SHEET_FACES = (
    ("calm", {"face": "k:standard"}),
    ("blink", {"face": "k:standard", "blink": "closed"}),
    ("talking", {"face": "k:standard", "mouth": "AI"}),
    ("surprised", {"face": "k:surprised"}),
    ("happy", {"face": "k:happy"}),
    ("sad", {"face": "k:sad"}),
    ("suspicious", {"face": "sus"}),
    ("shocked", {"face": "jawdrop"}),
    ("terrified", {"face": "terrified"}),
    ("amazed", {"face": "starstruck"}),
)


def preview_script(script: dict, n: int) -> dict:
    """A copy of the script with only its first n beats (for a quick preview render)."""
    return {**script, "beats": [dict(b) for b in script["beats"][:n]]}


def sheet_rows(timeline: dict) -> list[dict]:
    """A cast sheet: each drawn character in SHEET_FACES. Adds those cards to timeline["cards"];
    returns [{"who", "cards": [{"label", "key"}]}]."""
    rows = []
    for who, look in timeline["cast"].items():
        if "puppet" not in look and "build" not in look:
            continue
        row = {"who": who, "cards": []}
        for label, extra in SHEET_FACES:
            st = {"who": who, "face": "k:standard", "mouth": None, "blink": None, "pose": "stand"}
            st.update(extra)
            key = card_key(st)
            timeline["cards"][key] = st
            row["cards"].append({"label": label, "key": key})
        rows.append(row)
    return rows


def kit_library() -> dict:
    """What the RicksClips kit offers (cast, faces, hair, hats, outfits, ...), via cards.mjs --list."""
    node = shutil.which("node")
    if not node:
        raise RuntimeError("RicksClips characters need Node 18+ (node not found)")
    r = subprocess.run([node, str(CARDS_JS), "--list"], capture_output=True, text=True)  # noqa: S603
    if r.returncode:
        raise RuntimeError(r.stderr.strip() or "cards.mjs --list failed")
    return json.loads(r.stdout)


def probe_cards(looks: dict[str, dict]) -> list[str]:
    """Draw one calm card per character, so a look the kit can't draw fails at --check, before any
    narration is paid for ([] = fine)."""
    node = shutil.which("node")
    if not node:
        return ["RicksClips characters need Node 18+ (node not found)"]
    cards = {
        f"probe-{who}": {
            "who": who,
            "face": "k:standard",
            "mouth": None,
            "blink": None,
            "pose": "stand",
        }
        for who in looks
    }
    with tempfile.TemporaryDirectory() as tmp:
        job = Path(tmp) / "job.json"
        job.write_text(json.dumps({"cast": looks, "cards": cards}))
        r = subprocess.run(  # noqa: S603 - fixed argv
            [node, str(CARDS_JS), str(job), str(Path(tmp) / "cards")],
            capture_output=True,
            text=True,
        )
    return (
        [r.stderr.strip().splitlines()[-1] if r.stderr.strip() else "cards.mjs failed"]
        if r.returncode
        else []
    )


def kit_problems(script: dict, cast_lib: dict[str, dict]) -> list[str]:
    """RicksClips names in the cast and in `faces` that the kit does not have ([] = fine)."""
    kit_cast = [
        n for n in script.get("cast") or [] if {"puppet", "build"} & set(cast_lib.get(n, {}))
    ]
    if not kit_cast:
        return []
    try:
        lib = kit_library()
    except RuntimeError as err:
        return [str(err)]
    errs = []
    parts = {
        "hair": "hair",
        "hat": "hats",
        "outfit": "outfits",
        "stache": "staches",
        "beard": "beards",
        "form": "forms",
        "size": "sizes",
        "acc": "accessories",
    }
    for n in kit_cast:
        look = cast_lib[n]
        kind, _, name = str(look.get("puppet", "")).partition(":")
        if kind == "cast" and name in lib.get("real", []):
            errs.append(
                f"cast {n!r}: {name!r} is a real person; real people are kept generic "
                "(pick a character by role, e.g. a scientist or a king)"
            )
        elif kind == "cast" and name not in lib["cast"]:
            errs.append(f"cast {n!r}: no RicksClips character {name!r}")
        if kind == "form" and name not in lib["forms"]:
            errs.append(f"cast {n!r}: no RicksClips body form {name!r}")
        for key, group in parts.items():
            value = (look.get("build") or {}).get(key)
            if value and value not in lib[group]:
                errs.append(f"cast {n!r}: no RicksClips {key} {value!r}")
    for i, b in enumerate(script["beats"], 1):
        for who, face in (b.get("faces") or {}).items():
            if who in kit_cast and face not in lib["faces"]:
                errs.append(
                    f"beat {i}: no RicksClips face {face!r} (try k:surprised, jawdrop, sus)"
                )
    return errs or probe_cards({n: cast_lib[n] for n in kit_cast})


def render_cards(timeline: dict, run_dir: Path, public: Path) -> None:
    """Draw every card state of the timeline as SVG under run_dir/cards; adds the paths
    (timeline["card_files"]) and per-character card sizes (timeline["card_cast"])."""
    if not timeline.get("cards"):
        timeline["card_files"], timeline["card_cast"] = {}, {}
        return
    job = run_dir / "cards-job.json"
    job.write_text(json.dumps({"cast": timeline["cast"], "cards": timeline["cards"]}))
    out = run_dir / "cards"
    node = shutil.which("node") or "node"
    r = subprocess.run([node, str(CARDS_JS), str(job), str(out)], capture_output=True, text=True)  # noqa: S603
    if r.returncode:
        sys.exit(r.stderr.strip() or "drawing the RicksClips cards failed")
    index = json.loads((out / "index.json").read_text())
    timeline["card_files"] = {
        k: (out / f).relative_to(public).as_posix() for k, f in index["cards"].items()
    }
    timeline["card_cast"] = index["cast"]
    timeline["card_size"] = index["card"]


CHROME_CANDIDATES = [
    *sorted(
        REMOTION_DIR.glob("node_modules/.remotion/chrome-headless-shell/*/*/chrome-headless-shell")
    ),
    Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
]


def chrome_binary() -> str:
    """A headless Chrome to turn SVG drawings into PNG textures: $CHROME, Remotion's own browser
    (installed by setup.sh), Google Chrome, or chromium on the PATH."""
    env = os.environ.get("CHROME")
    if env and Path(env).exists():
        return env
    for path in CHROME_CANDIDATES:
        if path.exists():
            return str(path)
    for name in ("chromium", "chromium-browser", "google-chrome"):
        found = shutil.which(name)
        if found:
            return found
    sys.exit(
        "No headless Chrome for the 3D character textures: run scripts/setup.sh or set CHROME="
    )


def rasterize(svgs: list[Path], width: int, height: int) -> list[Path]:
    """<name>.svg -> <name>.png next to it (transparent background), a few at a time."""
    from concurrent.futures import ThreadPoolExecutor

    chrome = chrome_binary()

    def one(svg: Path) -> Path:
        png = svg.with_suffix(".png")
        r = subprocess.run(  # noqa: S603 - fixed argv
            [chrome, "--headless", "--disable-gpu", "--hide-scrollbars", "--no-sandbox",
             "--default-background-color=00000000", f"--window-size={width},{height}",
             f"--screenshot={png}", svg.resolve().as_uri()],
            capture_output=True, text=True, timeout=120,
        )  # fmt: skip
        if not png.exists():
            sys.exit(f"could not draw {svg.name} as a texture: {r.stderr.strip()[-400:]}")
        return png

    with ThreadPoolExecutor(max_workers=4) as pool:
        return list(pool.map(one, svgs))


def render_kit_textures(timeline: dict, run_dir: Path) -> dict:
    """Textures for the 3D kit characters in Blender: every card state's front drawing without
    arms and legs, plus each character's calm front (its shape) and its back, as PNGs.
    Returns {who: {"base", "back", "cards": {key: png}, "px", "ground"}} ({} with no kit cast)."""
    if not timeline.get("cards"):
        return {}
    job = run_dir / "kit3d-job.json"
    job.write_text(json.dumps({"cast": timeline["cast"], "cards": timeline["cards"]}))
    out = run_dir / "kit3d"
    node = shutil.which("node") or "node"
    r = subprocess.run(  # noqa: S603
        [node, str(CARDS_JS), "--bare", str(job), str(out)], capture_output=True, text=True
    )
    if r.returncode:
        sys.exit(r.stderr.strip() or "drawing the 3D character textures failed")
    index = json.loads((out / "index.json").read_text())
    card = index["card"]
    w, h = card["W"] * card["scale"], card["H"] * card["scale"]
    files = [*index["cards"].values(), *index["base"].values(), *index["back"].values()]
    print(f"drawing {len(files)} character textures ...", flush=True)
    rasterize([out / f for f in files], w, h)
    png = lambda f: str((out / f).with_suffix(".png"))  # noqa: E731
    kit = {}
    for who, size in index["cast"].items():
        kit[who] = {
            "base": png(index["base"][who]),
            "back": png(index["back"][who]),
            "cards": {
                k: png(f) for k, f in index["cards"].items() if timeline["cards"][k]["who"] == who
            },
            "px": size["px"],
            "ground": size["ground"],
            "card_w": card["W"],
            "card_h": card["H"],
        }
    return kit


def render_stills(timeline: dict, rows: list[dict], props: Path, out_dir: Path) -> None:
    """cast-sheet.png (every drawn character in its key faces) and one frame from the middle of
    each beat that has characters (beat-NN.png), for approval before a full render."""
    out_dir.mkdir(parents=True, exist_ok=True)
    npx = shutil.which("npx") or "npx"
    if rows:
        sheet = {
            "title": timeline["title"],
            "rows": rows,
            "files": timeline.get("card_files", {}),
            "width": 170 + 190 * max(len(r["cards"]) for r in rows) + 20,
            "height": 90 + 330 * len(rows) + 20,
        }
        sheet_props = props.with_name("sheet.json")
        sheet_props.write_text(json.dumps(sheet))
        run(
            [npx, "remotion", "still", "src/index.ts", "CastSheet", str(out_dir / "cast-sheet.png"),
             f"--props={sheet_props}", "--log=warn"],
            cwd=REMOTION_DIR,
        )  # fmt: skip
        print(f"wrote {out_dir / 'cast-sheet.png'}", flush=True)
    gl = "angle" if sys.platform == "darwin" else "swangle"
    for i, beat in enumerate(timeline["beats"], 1):
        if not beat["actors"]:
            continue
        frame = beat["from"] + beat["duration"] // 2
        out = out_dir / f"beat-{i:02d}.png"
        run(
            [npx, "remotion", "still", "src/index.ts", "Story", str(out), f"--props={props}",
             f"--frame={frame}", f"--gl={gl}", "--log=warn"],
            cwd=REMOTION_DIR,
        )  # fmt: skip
        print(f"wrote {out}", flush=True)


def blender_binary() -> str:
    found = os.environ.get("BLENDER") or shutil.which("blender")
    if not found and BLENDER_APP.exists():
        found = str(BLENDER_APP)
    if not found:
        sys.exit("Blender not found: install it (brew install --cask blender) or set BLENDER=")
    return found


def render_blender_background(timeline: dict, run_dir: Path, samples: int) -> Path:
    """Render the 3D scenes with Blender into run_dir/scene.mp4 (silent, no captions)."""
    plan = run_dir / "plan.json"
    data = blender_plan.build_plan(timeline)
    data["kit"] = render_kit_textures(timeline, run_dir)  # RicksClips characters as 3D figures
    plan.write_text(json.dumps(data))
    frames = run_dir / "frames"
    frames.mkdir()
    cmd = [
        blender_binary(),
        "-b",
        "--factory-startup",
        "--python",
        str(Path(__file__).resolve().parent / "blender_scene.py"),
        "--",
        str(plan),
        str(frames),
        str(samples),
    ]
    tail: list[str] = []
    with subprocess.Popen(  # noqa: S603 - fixed argv, no shell
        cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True
    ) as proc:
        assert proc.stdout is not None
        for line in proc.stdout:
            tail = (tail + [line.rstrip()])[-25:]
            if line.startswith("blender frame"):
                print(line.rstrip(), flush=True)
    n = len(list(frames.glob("f_*.jpg")))
    if proc.returncode or n != timeline["durationInFrames"]:
        sys.exit("Blender render failed:\n" + "\n".join(tail))
    video = run_dir / "scene.mp4"
    run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-framerate",
            str(timeline["fps"]),
            "-start_number",
            "0",
            "-i",
            str(frames / "f_%05d.jpg"),
            "-c:v",
            "libx264",
            "-crf",
            "16",
            "-pix_fmt",
            "yuv420p",
            str(video),
        ]
    )
    shutil.rmtree(frames, ignore_errors=True)
    return video


def pick_engine(choice: str, script: dict) -> str:
    """auto: Blender for documentary scripts in the 3d style when Blender is installed."""
    if choice != "auto":
        return choice
    wants_3d = script.get("mode") == "documentary" and script.get("style", "3d") == "3d"
    has_blender = bool(os.environ.get("BLENDER") or shutil.which("blender") or BLENDER_APP.exists())
    return "blender" if wants_3d and has_blender else "three"


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:60] or "short"


def main() -> None:
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument("script", type=Path)
    ap.add_argument("--out", type=Path)
    ap.add_argument(
        "--model", type=Path, default=Path(os.environ.get("PIPER_MODEL", DEFAULT_MODEL))
    )
    ap.add_argument(
        "--voice",
        choices=("auto", "elevenlabs", "piper"),
        default="auto",
        help="auto = ElevenLabs when a key is found, else Piper",
    )
    ap.add_argument(
        "--engine",
        choices=("auto", "three", "blender"),
        default="auto",
        help="blender = real 3D: lighting, solid characters (RicksClips characters too), slow; "
        "three = fast three.js preview with flat character cards; auto = blender for "
        "documentary scripts when Blender is installed, else three",
    )
    ap.add_argument(
        "--samples", type=int, default=16, help="Blender render samples (more = smoother, slower)"
    )
    ap.add_argument("--check", action="store_true", help="validate the script and exit")
    ap.add_argument("--preview", type=int, metavar="N", help="render only the first N beats")
    ap.add_argument(
        "--stills",
        type=Path,
        metavar="DIR",
        help="write a cast sheet and one still per beat with characters to DIR (no video)",
    )
    ap.add_argument("--no-captions", action="store_true", help="no captions or subtitles")
    args = ap.parse_args()

    script = json.loads(args.script.read_text())
    cast_lib = load_cast_library() if script.get("cast") is not None else {}
    errors = validate(script, cast_lib)
    errors = errors or kit_problems(script, cast_lib)
    if errors:
        sys.exit("Fix the story script:\n- " + "\n- ".join(errors))
    args.engine = pick_engine(args.engine, script)
    if args.engine == "blender" and script.get("style", "3d") != "3d":
        sys.exit('--engine blender draws the 3d style only (set "style": "3d")')
    if args.check:
        print("Script OK")
        return
    if args.preview:
        script = preview_script(script, args.preview)
    for tool in ("ffmpeg", "npx"):
        if not shutil.which(tool):
            sys.exit(f"{tool} not found: run scripts/setup.sh first")
    voice, el_key = pick_voice(args.voice)
    if voice == "piper" and not args.model.exists():
        sys.exit(f"Voice model {args.model} not found: run scripts/setup.sh first")
    if not (REMOTION_DIR / "node_modules").is_dir():
        sys.exit("Renderer dependencies missing: run scripts/setup.sh first")

    out = args.out or Path("/mnt/session/outputs") / f"{slugify(script['title'])}.mp4"
    if not args.stills:  # stills go to their own folder; no video is written
        out.parent.mkdir(parents=True, exist_ok=True)
    public = REMOTION_DIR / "public"
    public.mkdir(exist_ok=True)
    run_dir = Path(tempfile.mkdtemp(prefix="run-", dir=public))
    try:
        durations, audio, lipsync = [], [], []
        print(f"voice: {voice}", flush=True)
        if voice == "piper" and any(c.get("voice") for c in cast_lib.values()):
            print("note: Piper has one voice; character voices need ElevenLabs", flush=True)
        for i, beat in enumerate(script["beats"], 1):
            wav = run_dir / f"beat-{i:02d}.wav"
            line = beat["line"].strip()
            alignment = None
            if voice == "elevenlabs":
                who = cast_lib.get(beat.get("speaker", NARRATOR), {})
                _, alignment = narrate_elevenlabs(
                    line, el_key, wav, who.get("voice"), beat.get("delivery")
                )
            else:
                narrate(line, args.model, wav)
            start, secs = trim_silence(wav)  # written pauses are then exact silence
            durations.append(secs)
            lipsync.append(visemes(alignment, FPS, start) if alignment else None)
            audio.append(wav.relative_to(public).as_posix())
            print(f"narrated beat {i}/{len(script['beats'])} ({secs:.1f}s)", flush=True)
        sfx = {k: p.relative_to(public).as_posix() for k, p in make_sfx(public / "sfx").items()}
        timeline = build_timeline(script, durations, audio, sfx, cast_lib, lipsync)
        rows = sheet_rows(timeline) if args.stills else []
        render_cards(timeline, run_dir, public)  # RicksClips characters as SVG cards
        if args.no_captions:
            timeline["captions"] = False
        if args.stills:
            props = run_dir / "timeline.json"
            props.write_text(json.dumps(timeline))
            render_stills(timeline, rows, props, args.stills.resolve())
            return
        print(f"engine: {args.engine}", flush=True)
        if args.engine == "blender":
            secs = timeline["durationInFrames"] / FPS
            print(f"rendering the 3D scenes in Blender ({secs:.1f}s of video) ...", flush=True)
            scene = render_blender_background(timeline, run_dir, args.samples)
            timeline["background"] = scene.relative_to(public).as_posix()
        props = run_dir / "timeline.json"
        props.write_text(json.dumps(timeline))
        secs = timeline["durationInFrames"] / FPS
        print(f"rendering {secs:.1f}s, {len(timeline['cuts'])} cuts ...", flush=True)
        render(props, out.resolve())
    finally:
        shutil.rmtree(run_dir, ignore_errors=True)
    print(f"Rendered {out} ({secs:.1f}s)")


if __name__ == "__main__":
    main()
