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
ELEVENLABS_MODEL = "eleven_multilingual_v2"

STYLES = ("3d", "stick")
SETTINGS = ("city", "room", "nature", "space", "stage", "void")
ACTIONS = ("idle", "walk", "run", "point", "shock", "fall", "celebrate", "think", "wave", "sad")
CAMERAS = ("wide", "close", "low", "high", "orbit", "side", "push")
PROPS = ("ball", "box", "tree", "house", "car", "phone", "money", "trophy", "rocket")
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
WITH_SPOTS = ([1.3, 0.0, -0.25], [-1.3, 0.0, -0.25])  # three.js coords, beside `who`
REACTIONS = {"shock": "shock", "fall": "shock", "celebrate": "celebrate", "sad": "sad"}


def look_problems(name: str, look: dict) -> list[str]:
    """What is wrong with one cast file (empty list = fine)."""
    errs = []
    if not CAST_NAME.match(name):
        errs.append(f"cast {name!r}: names are lowercase letters, digits, - or _")
    if look.get("name") != name:
        errs.append(f"cast {name!r}: `name` must match the file name")
    if not HEX.match(str(look.get("shirt", ""))):
        errs.append(f"cast {name!r}: `shirt` must be a #rrggbb colour")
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
    return errs


def validate(script: dict, cast_lib: dict[str, dict] | None = None) -> list[str]:
    """Return every problem with the script (empty list = valid). cast_lib: the cast library
    (loaded from CAST_DIR when the script has a cast and none is given)."""
    errors: list[str] = []
    beats = script.get("beats")
    if not isinstance(beats, list) or not 3 <= len(beats) <= 24:
        return ["`beats` must be a list of 3-24 beats"]
    if not str(script.get("title", "")).strip():
        errors.append("`title` is required")
    if script.get("style", "3d") not in STYLES:
        errors.append(f"`style` must be one of {STYLES}")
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
        elif words > 22:
            errors.append(f"{where}: line has {words} words; keep it under 22 (split the beat)")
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
    if total_words > 220:
        errors.append(f"narration has {total_words} words; keep it under 220 (~75 s)")
    if script.get("cast") is not None and cast_lib is None:
        cast_lib = load_cast_library()
    return errors + cast_problems(script, cast_lib or {})


def beat_actors(script: dict, beat: dict) -> list[dict]:
    """Who stands where in a beat (three.js coords), what they do and whether they lip-sync."""
    if script.get("cast") is None:  # one character, who speaks every line (as before casts)
        return [{"name": HERO, "pos": [0, 0, 0], "yaw": 0, "action": beat["action"], "talks": True}]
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
    return actors


def cast_looks(script: dict, palette: dict, cast_lib: dict[str, dict]) -> dict[str, dict]:
    if script.get("cast") is None:
        return {
            HERO: {"shirt": palette["kit"], "hair": "#4a2f1d", "body": "standard", "height": 1.6}
        }
    keys = ("shirt", "hair", "body", "height")
    return {
        n: {k: cast_lib[n].get(k, d) for k, d in zip(keys, (None, None, "standard", 1.6))}  # noqa: B905
        for n in script["cast"]
    }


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
) -> dict:
    """Frame-accurate timeline for the Remotion Story composition (pure: no I/O)."""
    width, height = FORMATS[script.get("format", "vertical")]
    palette = {"bg": "#20232a", "accent": "#ffd23f", "kit": "#e63946"}
    palette.update(script.get("palette") or {})
    beats, cuts, cursor, last_camera, k = [], [], 0, None, 0
    beats_in = script["beats"]
    for i, (b, dur) in enumerate(zip(beats_in, durations)):  # noqa: B905
        n = max(MIN_BEAT_FRAMES, math.ceil(dur * FPS) + GAP_FRAMES)
        beats.append(
            {
                "from": cursor,
                "duration": n,
                "line": b["line"].strip(),
                "setting": b.get("setting", "city"),
                "action": b.get("action", "idle"),
                "props": b.get("props", []),
                "actors": beat_actors(script, {**b, "action": b.get("action", "idle")}),
                "audio": audio[i],
                "chunks": caption_chunks(b["line"].strip(), n, b.get("emphasis", [])),
            }
        )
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
                    "sfx": sfx.get(effect) if effect and effect != "none" else None,
                }
            )
            last_camera = camera
        cursor += n
    return {
        "title": script["title"].strip(),
        "style": script.get("style", "3d"),
        "fps": FPS,
        "width": width,
        "height": height,
        "durationInFrames": cursor,
        "palette": palette,
        "cast": cast_looks(script, palette, cast_lib or {}),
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


def narrate_elevenlabs(text: str, key: str, out_wav: Path, voice_id: str | None = None) -> float:
    """Synthesize one line with ElevenLabs (MP3), convert it to WAV; return its length in seconds.
    voice_id: a character's voice; default = ELEVENLABS_VOICE_ID or the narrator voice."""
    voice = voice_id or os.environ.get("ELEVENLABS_VOICE_ID", ELEVENLABS_VOICE)
    url = ELEVENLABS_TTS_URL.format(voice_id=urllib.parse.quote(voice, safe=""))
    url += "?" + urllib.parse.urlencode({"output_format": "mp3_44100_128"})
    body = {
        "text": text,
        "model_id": os.environ.get("ELEVENLABS_MODEL", ELEVENLABS_MODEL),
        "voice_settings": {"stability": 0.5, "similarity_boost": 0.75},
    }
    req = urllib.request.Request(  # noqa: S310 - fixed https URL
        url,
        data=json.dumps(body).encode(),
        headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:  # noqa: S310
            mp3 = resp.read()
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
        return w.getnframes() / w.getframerate()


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
    plan.write_text(json.dumps(blender_plan.build_plan(timeline)))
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
        choices=("three", "blender"),
        default="three",
        help="three = fast three.js render; blender = real lighting and an animated character",
    )
    ap.add_argument(
        "--samples", type=int, default=16, help="Blender render samples (more = smoother, slower)"
    )
    ap.add_argument("--check", action="store_true", help="validate the script and exit")
    args = ap.parse_args()

    script = json.loads(args.script.read_text())
    cast_lib = load_cast_library() if script.get("cast") is not None else {}
    errors = validate(script, cast_lib)
    if errors:
        sys.exit("Fix the story script:\n- " + "\n- ".join(errors))
    if args.engine == "blender" and script.get("style", "3d") != "3d":
        sys.exit('--engine blender draws the 3d style only (set "style": "3d")')
    if args.check:
        print("Script OK")
        return
    for tool in ("ffmpeg", "npx"):
        if not shutil.which(tool):
            sys.exit(f"{tool} not found: run scripts/setup.sh first")
    voice, el_key = pick_voice(args.voice)
    if voice == "piper" and not args.model.exists():
        sys.exit(f"Voice model {args.model} not found: run scripts/setup.sh first")
    if not (REMOTION_DIR / "node_modules").is_dir():
        sys.exit("Renderer dependencies missing: run scripts/setup.sh first")

    out = args.out or Path("/mnt/session/outputs") / f"{slugify(script['title'])}.mp4"
    out.parent.mkdir(parents=True, exist_ok=True)
    public = REMOTION_DIR / "public"
    public.mkdir(exist_ok=True)
    run_dir = Path(tempfile.mkdtemp(prefix="run-", dir=public))
    try:
        durations, audio = [], []
        print(f"voice: {voice}", flush=True)
        if voice == "piper" and any(c.get("voice") for c in cast_lib.values()):
            print("note: Piper has one voice; character voices need ElevenLabs", flush=True)
        for i, beat in enumerate(script["beats"], 1):
            wav = run_dir / f"beat-{i:02d}.wav"
            line = beat["line"].strip()
            if voice == "elevenlabs":
                who = cast_lib.get(beat.get("speaker", NARRATOR), {})
                durations.append(narrate_elevenlabs(line, el_key, wav, who.get("voice")))
            else:
                durations.append(narrate(line, args.model, wav))
            audio.append(wav.relative_to(public).as_posix())
            print(f"narrated beat {i}/{len(script['beats'])} ({durations[-1]:.1f}s)", flush=True)
        sfx = {k: p.relative_to(public).as_posix() for k, p in make_sfx(public / "sfx").items()}
        timeline = build_timeline(script, durations, audio, sfx, cast_lib)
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
