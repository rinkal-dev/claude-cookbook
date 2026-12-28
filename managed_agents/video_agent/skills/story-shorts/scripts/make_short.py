#!/usr/bin/env python3
"""Turn a story script (JSON) into a narrated, captioned, 3D-animated short.

    python3 make_short.py story.json                      # -> /mnt/session/outputs/<title>.mp4
    python3 make_short.py story.json --out ./short.mp4
    python3 make_short.py story.json --check              # validate only, no rendering

Steps: validate -> narrate each beat (Piper TTS) -> time captions and cuts -> generate
sound effects (ffmpeg) -> render with Remotion (scripts/../remotion).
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
import wave
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent
REMOTION_DIR = SKILL_DIR / "remotion"
DEFAULT_MODEL = Path.home() / ".cache" / "story-shorts" / "voices" / "en_US-amy-medium.onnx"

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


def validate(script: dict) -> list[str]:
    """Return every problem with the script (empty list = valid)."""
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
    return errors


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
    script: dict, durations: list[float], audio: list[str], sfx: dict[str, str]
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
            "npx",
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
    ap.add_argument("--check", action="store_true", help="validate the script and exit")
    args = ap.parse_args()

    script = json.loads(args.script.read_text())
    errors = validate(script)
    if errors:
        sys.exit("Fix the story script:\n- " + "\n- ".join(errors))
    if args.check:
        print("Script OK")
        return
    for tool in ("ffmpeg", "npx"):
        if not shutil.which(tool):
            sys.exit(f"{tool} not found: run scripts/setup.sh first")
    if not args.model.exists():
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
        for i, beat in enumerate(script["beats"], 1):
            wav = run_dir / f"beat-{i:02d}.wav"
            durations.append(narrate(beat["line"].strip(), args.model, wav))
            audio.append(wav.relative_to(public).as_posix())
            print(f"narrated beat {i}/{len(script['beats'])} ({durations[-1]:.1f}s)", flush=True)
        sfx = {k: p.relative_to(public).as_posix() for k, p in make_sfx(public / "sfx").items()}
        timeline = build_timeline(script, durations, audio, sfx)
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
