"""Prompt in, story short out — rendered on this machine. Claude writes the story; the local
story-shorts pipeline narrates, animates, captions and renders it.

    ./make-short "a shy kid who becomes a chess champion"
    ./make-short "a cat that runs a bakery" --seconds 20 --style stick --format landscape
    ./make-short "fred tries out for the team" --cast fred,coach,rex   # characters from cast/
    ./make-short --script output/a-shy-kid.json      # re-render a script you edited (no API call)
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import os
import subprocess
import sys
from pathlib import Path
from typing import Any

import anthropic
import story_director
from config import ROOT
from dotenv import load_dotenv

SKILL = ROOT / "skills" / "story-shorts"
MODEL = "claude-opus-5-5"
WORDS_PER_SECOND = 3.2  # measured on the Piper "amy" voice at the pipeline's speaking rate
NO_CREDENTIALS = (
    "Add ANTHROPIC_API_KEY=sk-ant-... to video_agent/.env (create a key at platform.claude.com), "
    "or run `ant auth login`."
)

_spec = importlib.util.spec_from_file_location("make_short", SKILL / "scripts" / "make_short.py")
assert _spec and _spec.loader
make_short = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(make_short)


def story_schema(cast: list[str] | None = None) -> dict[str, Any]:
    """JSON schema for the script, built from the renderer's own lists so they can't drift.
    With a cast, every beat also says who acts, who else is in the shot and who speaks."""
    enum = lambda values: {"type": "string", "enum": list(values)}  # noqa: E731
    beat = {
        "type": "object",
        "properties": {
            "line": {"type": "string", "description": "One spoken sentence, 4-16 words."},
            "setting": enum(make_short.SETTINGS),
            "action": enum(make_short.ACTIONS),
            "camera": enum(("auto", *make_short.CAMERAS)),
            "props": {"type": "array", "items": enum(make_short.PROPS)},
            "sfx": enum(make_short.SFX),
            "emphasis": {"type": "array", "items": {"type": "string"}},
        },
        "required": ["line", "setting", "action", "camera", "props", "sfx", "emphasis"],
        "additionalProperties": False,
    }
    if cast:
        beat["properties"] |= {
            "who": enum(cast),
            "with": {"type": "array", "items": enum(cast)},
            "speaker": enum((make_short.NARRATOR, *cast)),
        }
        beat["required"] = [*beat["required"], "who", "with", "speaker"]
    hex_color = {"type": "string", "description": "#rrggbb"}
    return {
        "type": "object",
        "properties": {
            "title": {"type": "string", "description": "2-5 words, punchy."},
            "palette": {
                "type": "object",
                "properties": {"accent": hex_color, "kit": hex_color},
                "required": ["accent", "kit"],
                "additionalProperties": False,
            },
            "beats": {"type": "array", "items": beat},
        },
        "required": ["title", "palette", "beats"],
        "additionalProperties": False,
    }


def writing_guide() -> str:
    """The storytelling rules and field reference from SKILL.md (sections 2 and 3)."""
    text = (SKILL / "SKILL.md").read_text()
    start, end = text.find("## 2."), text.find("## 4.")
    return text[start:end] if 0 <= start < end else text


SYSTEM = """You write scripts for short, narrator-driven animated story videos.
Follow the writing guide below exactly. Output only the JSON script.
Use "auto" as the camera unless a specific angle makes the beat land harder.
Stories and characters must be original: no real, identifiable people and no existing
creators' characters, branding or catchphrases.

<writing_guide>
{guide}
</writing_guide>"""


def clean(script: dict[str, Any]) -> dict[str, Any]:
    for beat in script["beats"]:
        if beat.get("camera") == "auto":
            del beat["camera"]
        beat["props"] = beat.get("props", [])[:4]
    return script


def cast_brief(cast: list[str], cast_lib: dict[str, dict]) -> str:
    lines = [f"- {n}: {cast_lib[n].get('description', '')}".rstrip(": ") for n in cast]
    return "\n\nCharacters (use only these, by these names):\n" + "\n".join(lines)


def write_story(
    client: anthropic.Anthropic,
    prompt: str,
    seconds: int,
    style: str,
    fmt: str,
    cast: list[str] | None = None,
    cast_lib: dict[str, dict] | None = None,
) -> dict[str, Any]:
    words = round(seconds * WORDS_PER_SECOND)
    brief = cast_brief(cast, cast_lib or {}) if cast else ""
    messages: list[dict[str, Any]] = [
        {
            "role": "user",
            "content": (
                f"Story idea: {prompt}\n\nTarget length: about {seconds} seconds of narration "
                f"(~{words} words in total across all beats).{brief}"
            ),
        }
    ]
    for attempt in range(2):  # one retry, with the validator's complaints
        response = client.beta.messages.create(
            model=MODEL,
            max_tokens=16000,
            system=SYSTEM.format(guide=writing_guide()),
            messages=messages,
            output_config={
                "effort": "medium",
                "format": {"type": "json_schema", "schema": story_schema(cast)},
            },
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
        )
        if response.stop_reason == "refusal":
            sys.exit("Claude declined to write this story. Try a different idea.")
        if response.stop_reason == "max_tokens":
            sys.exit("The story was cut off (max_tokens). Try a shorter --seconds.")
        text = next(b.text for b in response.content if b.type == "text")
        script = clean(json.loads(text)) | {"style": style, "format": fmt}
        if cast:
            script["cast"] = cast
        errors = make_short.validate(script, cast_lib)
        if not errors:
            return script
        print(f"Script needed fixes (attempt {attempt + 1}): {'; '.join(errors)}", flush=True)
        messages += [
            {"role": "assistant", "content": response.content},
            {
                "role": "user",
                "content": "Fix these problems and return the full script:\n- "
                + "\n- ".join(errors),
            },
        ]
    sys.exit("Couldn't get a valid script after a retry:\n- " + "\n- ".join(errors))


_imp = importlib.util.spec_from_file_location("story_import", SKILL / "scripts" / "story_import.py")
assert _imp and _imp.loader
story_import = importlib.util.module_from_spec(_imp)
_imp.loader.exec_module(story_import)


def script_from_story(path: Path, fmt: str) -> dict[str, Any]:
    """A documentary script from a voiceover text (story.txt format), with plain default scenes
    (the narration over a lit, empty set); add settings, characters and props to the saved JSON."""
    try:
        parsed = story_import.parse_story(path.read_text())
    except ValueError as err:
        sys.exit(str(err))
    beats = [
        {k: b[k] for k in ("line", "pause_after", "delivery") if k in b} | {"setting": "void"}
        for b in parsed["beats"]
    ]
    return {"title": parsed["title"], "mode": "documentary", "format": fmt, "beats": beats}


def require_credentials() -> None:
    has_profile = (Path.home() / ".config" / "anthropic").is_dir()
    if not (
        os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("ANTHROPIC_AUTH_TOKEN") or has_profile
    ):
        sys.exit(NO_CREDENTIALS)


def story_script(path: Path, fmt: str, direct: bool = True) -> dict[str, Any]:
    """A documentary script from a voiceover text. With `direct`, Claude picks the characters,
    sets, cameras, props and faces (new characters join the cast library); without, plain sets."""
    script = script_from_story(path, fmt)
    if not direct:
        return script
    require_credentials()
    try:
        kit = make_short.kit_library()  # the RicksClips characters Claude may pick from
    except RuntimeError as err:
        sys.exit(f"{err}\n(or run with --no-direct for plain sets)")
    print("Claude is choosing characters and scenes...", flush=True)
    cast_lib = make_short.load_cast_library()
    try:
        script, new_cast = story_director.direct_story(anthropic.Anthropic(), script, cast_lib, kit)
    except anthropic.AuthenticationError:
        sys.exit("Your Anthropic credentials were rejected. " + NO_CREDENTIALS)
    for path_ in story_director.save_cast(new_cast):
        print(f"new character saved: {path_}", flush=True)
    return script


def main() -> None:
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument("prompt", nargs="?", help="The story idea (asked for if omitted)")
    ap.add_argument("--seconds", type=int, default=30, help="Target length, 8-75 (default 30)")
    ap.add_argument("--style", choices=make_short.STYLES, default="3d")
    ap.add_argument("--format", choices=list(make_short.FORMATS), default="vertical")
    ap.add_argument("--script", type=Path, help="Render this script JSON instead of writing one")
    ap.add_argument(
        "--story",
        type=Path,
        help="Import a voiceover text (story.txt format); Claude picks characters and scenes",
    )
    ap.add_argument(
        "--no-direct",
        action="store_true",
        help="With --story: plain sets, no characters (skips Claude choosing the visuals)",
    )
    ap.add_argument("--preview", type=int, metavar="N", help="Render only the first N beats")
    ap.add_argument("--stills", type=Path, metavar="DIR", help="Write approval stills, no video")
    ap.add_argument("--no-captions", action="store_true", help="No captions or subtitles")
    ap.add_argument(
        "--cast",
        help="Comma-separated characters from skills/story-shorts/cast/ (e.g. fred,maya,rex)",
    )
    ap.add_argument("--out-dir", type=Path, default=ROOT / "output")
    ap.add_argument(
        "--engine",
        choices=("auto", "three", "blender"),
        default="auto",
        help="blender = real 3D (lighting, solid RicksClips characters; slower); three = fast "
        "preview with flat cards; auto = blender for documentary stories when installed",
    )
    ap.add_argument(
        "--samples", type=int, default=16, help="Blender render samples (more = smoother, slower)"
    )
    ap.add_argument(
        "--voice",
        choices=("auto", "elevenlabs", "piper"),
        default="auto",
        help="auto = ElevenLabs when ELEVENLABS_API_KEY is set, else the local Piper voice",
    )
    args = ap.parse_args()
    if not 8 <= args.seconds <= 75:
        sys.exit("--seconds must be between 8 and 75")
    if args.engine == "blender" and args.style != "3d":
        sys.exit("--engine blender draws the 3d style only (drop --style stick)")

    load_dotenv(ROOT / ".env")  # ANTHROPIC_* for the story, ELEVENLABS_API_KEY for the voice
    if args.script:
        script = json.loads(args.script.read_text())
    elif args.story:
        script = story_script(args.story, args.format, direct=not args.no_direct)
    else:
        prompt = (args.prompt or input("What story should I make? ")).strip()
        if not prompt:
            sys.exit("No story idea given.")
        require_credentials()
        cast = [n.strip() for n in args.cast.split(",") if n.strip()] if args.cast else None
        cast_lib = make_short.load_cast_library() if cast else {}
        if cast:
            errors = make_short.cast_problems({"cast": cast, "beats": []}, cast_lib)
            if errors:
                sys.exit("; ".join(errors))
        print("Writing the story with Claude...", flush=True)
        try:
            script = write_story(
                anthropic.Anthropic(),
                prompt,
                args.seconds,
                args.style,
                args.format,
                cast,
                cast_lib,
            )
        except anthropic.AuthenticationError:
            sys.exit("Your Anthropic credentials were rejected. " + NO_CREDENTIALS)

    slug = make_short.slugify(script["title"])
    args.out_dir.mkdir(parents=True, exist_ok=True)
    script_path = args.out_dir / f"{slug}.json"
    if not args.script:
        script_path.write_text(json.dumps(script, indent=2, ensure_ascii=False) + "\n")
    print(f"\n{script['title']}")
    for i, beat in enumerate(script["beats"], 1):
        print(f"  {i}. {beat['line']}")
    print(f"Script saved to {script_path} (edit it and re-render with --script)\n", flush=True)

    video = args.out_dir / f"{slug}.mp4"
    cmd = [
        sys.executable,
        str(SKILL / "scripts" / "make_short.py"),
        str(args.script or script_path),
        "--out",
        str(video),
        "--voice",
        args.voice,
        "--engine",
        args.engine,
        "--samples",
        str(args.samples),
    ]
    if args.preview:
        cmd += ["--preview", str(args.preview)]
    if args.stills:
        cmd += ["--stills", str(args.stills)]
    if args.no_captions:
        cmd.append("--no-captions")
    with subprocess.Popen(  # noqa: S603 - fixed argv, no shell
        cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True
    ) as proc:
        assert proc.stdout is not None
        for line in proc.stdout:
            # Keep our own progress lines and errors; drop Remotion's per-frame counters.
            if not line.startswith(("Rendered ", "Encoded ")) or line.startswith("Rendered /"):
                print(line, end="", flush=True)
    if proc.returncode:
        sys.exit(f"Rendering failed (exit {proc.returncode}).")
    print(f"\nDone: {args.stills if args.stills else video}")


if __name__ == "__main__":
    main()
