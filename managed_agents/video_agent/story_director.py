"""Claude directs an imported story: picks the RicksClips characters, sets, cameras, props, moods and
faces for every line of a documentary script. The spoken lines, pauses and delivery notes come from
the story text and are never changed. Real people are kept generic: the kit's "Famous figures" are not
offered, and `make_short.kit_problems` rejects them.

    script, new_cast = direct_story(anthropic.Anthropic(), script, cast_lib, make_short.kit_library())
    save_cast(new_cast)  # new characters join the cast library for later stories
"""

from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path
from typing import Any

import anthropic
from config import ROOT

SKILL = ROOT / "skills" / "story-shorts"
MODEL = "claude-opus-5-5"

_spec = importlib.util.spec_from_file_location("make_short", SKILL / "scripts" / "make_short.py")
assert _spec and _spec.loader
make_short = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(make_short)

BUILD_KEYS = ("form", "size", "outfit", "hair", "hat", "stache", "beard")

SYSTEM = """You are the director of a narrated, documentary-style animated short. The narration is
fixed; you choose what the viewer sees on every line, using only the building blocks listed below.

Characters are drawn RicksClips cartoon characters:
- Reuse a character from <library> when one fits a role (set "reuse": true and use its name).
- Otherwise pick the closest character from <catalog> by role (set "puppet"), or, when nothing in the
  catalog fits, build one from kit parts (leave "puppet" empty and fill "build"; use only part names
  listed in <parts>; "" means none).
- Real people are kept generic: never name or imitate a real person. Show them by role instead (an
  ambassador in a suit, a scientist, a king). Keep every description generic too.
- 1-6 characters. Names are short lowercase roles (technician, ambassador, kid); a new character may
  not take a name that is already in <library>. Heights 1.2-2.0 m (children about 1.25).

Every line gets one beat, in order (exactly one beat per numbered line):
- "who": the character the line is about, centre of the shot; "" for a shot of only the set and
  props (an "insert" on an object, an establishing "wide"). With who "", "with" and "faces" are empty.
- "with": up to 2 more characters in the shot; "with" plus "props" share 4 places.
- "faces": an expression for a character in the shot when the line calls for one (surprise, a twist,
  suspicion); otherwise leave it empty and the action sets the face.
- "camera": "auto" unless a specific framing helps. The edit is made of long, moving shots: a shot
  runs on across lines while the setting, the people on screen (and, with nobody, the first prop)
  stay the same, and a camera only sets the framing of a new shot. So to cut, change what the viewer
  sees (another setting, another character, another object); keep it the same to let a moment
  breathe. Keep a scene in the same setting while the story stays there.
- "mood" follows the section of the story; "sfx" is "none" except for a real hit (a reveal, a twist).
- Show the thing the narration talks about (the object as a prop, the person as a character);
  avoid the same shot twice in a row.

<settings>{settings}</settings>
<cameras>{cameras}</cameras>
<actions>{actions}</actions>
<props>{props}</props>
<moods>{moods}</moods>
<sfx>{sfx}</sfx>
<faces>{faces}</faces>
<parts>
forms: {forms}
sizes: thin standard fat
hair: {hair}
hats: {hats}
outfits: {outfits}
staches: {staches}
beards: {beards}
</parts>
<catalog>
{catalog}
</catalog>
<library>
{library}
</library>"""


def drawn_library(cast_lib: dict[str, dict]) -> dict[str, dict]:
    """The cast-library characters that are RicksClips cards (the only kind a documentary mixes)."""
    return {n: look for n, look in cast_lib.items() if "puppet" in look or "build" in look}


def director_schema(kit: dict) -> dict[str, Any]:
    """Structured output for the director, built from the renderer's and the kit's own lists."""
    enum = lambda values: {"type": "string", "enum": list(values)}  # noqa: E731
    text = {"type": "string"}
    build = {
        "type": "object",
        "properties": {
            "form": enum(("", *kit["forms"])),
            "size": enum(("", "thin", "standard", "fat")),
            **{k: text for k in BUILD_KEYS[2:]},
        },
        "required": list(BUILD_KEYS),
        "additionalProperties": False,
    }
    character = {
        "type": "object",
        "properties": {
            "name": text,
            "description": text,
            "reuse": {"type": "boolean"},
            "puppet": enum(("", *(c["puppet"] for c in kit["catalog"]))),
            "build": build,
            "height": {"type": "number"},
        },
        "required": ["name", "description", "reuse", "puppet", "build", "height"],
        "additionalProperties": False,
    }
    face = {
        "type": "object",
        "properties": {"who": text, "face": enum(kit["faces"])},
        "required": ["who", "face"],
        "additionalProperties": False,
    }
    beat = {
        "type": "object",
        "properties": {
            "who": text,
            "with": {"type": "array", "items": text},
            "setting": enum(make_short.SETTINGS),
            "camera": enum(("auto", *make_short.CAMERAS)),
            "action": enum(make_short.ACTIONS),
            "props": {"type": "array", "items": enum(make_short.PROPS)},
            "sfx": enum(make_short.SFX),
            "mood": enum(make_short.MOODS),
            "faces": {"type": "array", "items": face},
        },
        "required": ["who", "with", "setting", "camera", "action", "props", "sfx", "mood", "faces"],
        "additionalProperties": False,
    }
    hex_color = {"type": "string", "description": "#rrggbb"}
    return {
        "type": "object",
        "properties": {
            "palette": {
                "type": "object",
                "properties": {"accent": hex_color, "bg": hex_color},
                "required": ["accent", "bg"],
                "additionalProperties": False,
            },
            "cast": {"type": "array", "items": character},
            "beats": {"type": "array", "items": beat},
        },
        "required": ["palette", "cast", "beats"],
        "additionalProperties": False,
    }


def system_prompt(kit: dict, library: dict[str, dict]) -> str:
    words = lambda values: " ".join(values)  # noqa: E731
    catalog = "\n".join(f"{c['puppet']} | {c['label']} | {c['theme']}" for c in kit["catalog"])
    lib = "\n".join(f"{n} | {look.get('description', '')}" for n, look in library.items())
    return SYSTEM.format(
        settings=words(make_short.SETTINGS),
        cameras=words(make_short.CAMERAS),
        actions=words(make_short.ACTIONS),
        props=words(make_short.PROPS),
        moods=words(make_short.MOODS),
        sfx=words(make_short.SFX),
        faces=words(kit["faces"]),
        forms=words(kit["forms"]),
        hair=words(kit["hair"]),
        hats=words(kit["hats"]),
        outfits=words(kit["outfits"]),
        staches=words(kit["staches"]),
        beards=words(kit["beards"]),
        catalog=catalog,
        library=lib or "(empty)",
    )


def story_brief(script: dict) -> str:
    lines = [f"Title: {script['title']}", "", "Narration (one beat per numbered line):"]
    for i, b in enumerate(script["beats"], 1):
        note = f"  [{b['delivery']}]" if b.get("delivery") else ""
        lines.append(f"{i}. {b['line']}{note}")
    return "\n".join(lines)


def merge(
    script: dict, data: dict, cast_lib: dict[str, dict]
) -> tuple[dict, dict[str, dict], list[str]]:
    """The script with Claude's visuals, the new characters' looks, and what is wrong with them."""
    errs: list[str] = []
    library = drawn_library(cast_lib)
    new_cast: dict[str, dict] = {}
    names = []
    for c in data.get("cast", []):
        name = c["name"]
        names.append(name)
        if c.get("reuse"):
            if name not in library:
                errs.append(f"cast {name!r}: reuse is only for names in <library>")
            continue
        if name in cast_lib:
            errs.append(f"cast {name!r}: that name is taken in the library; choose another name")
            continue
        look = {"name": name, "description": c.get("description", ""), "height": c.get("height")}
        if c.get("puppet"):
            look["puppet"] = c["puppet"]
        else:
            parts = {k: v for k, v in (c.get("build") or {}).items() if v}
            look["build"] = parts or {"form": "standard"}
        new_cast[name] = look
    lines = script["beats"]
    visuals = data.get("beats", [])
    if len(visuals) != len(lines):
        errs.append(f"the story has {len(lines)} lines, so give exactly {len(lines)} beats")
    beats = []
    for line, v in zip(lines, visuals):  # noqa: B905 - a length mismatch is reported above
        beat = {k: line[k] for k in ("line", "pause_after", "delivery") if k in line}
        for key in ("setting", "action", "mood", "sfx"):
            beat[key] = v[key]
        if v["camera"] != "auto":
            beat["camera"] = v["camera"]
        beat["props"] = v["props"][:4]
        if v["who"]:
            beat["who"] = v["who"]
            if v["with"]:
                beat["with"] = v["with"]
            if v["faces"]:
                beat["faces"] = {f["who"]: f["face"] for f in v["faces"]}
        beats.append(beat)
    out = {
        **{k: v for k, v in script.items() if k != "beats"},
        "palette": dict(data.get("palette") or {}),
        "cast": names,
        "beats": beats,
    }
    return out, new_cast, errs


def direct_story(
    client: anthropic.Anthropic, script: dict, cast_lib: dict[str, dict], kit: dict
) -> tuple[dict, dict[str, dict]]:
    """Claude's visuals for every line of `script` (one retry with the validator's problems).
    Returns the finished script and the new characters (not saved yet)."""
    library = drawn_library(cast_lib)
    messages: list[dict[str, Any]] = [{"role": "user", "content": story_brief(script)}]
    errs: list[str] = []
    for attempt in range(2):
        response = client.beta.messages.create(
            model=MODEL,
            max_tokens=32000,
            system=system_prompt(kit, library),
            messages=messages,
            output_config={
                "effort": "medium",
                "format": {"type": "json_schema", "schema": director_schema(kit)},
            },
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
        )
        if response.stop_reason == "refusal":
            sys.exit("Claude declined to direct this story.")
        if response.stop_reason == "max_tokens":
            sys.exit("The directions were cut off (max_tokens). Try a shorter story.")
        text = next(b.text for b in response.content if b.type == "text")
        out, new_cast, errs = merge(script, json.loads(text), cast_lib)
        if not errs:
            lib = {**cast_lib, **new_cast}
            errs = make_short.validate(out, lib) or make_short.kit_problems(out, lib)
        if not errs:
            return out, new_cast
        print(f"Directions needed fixes (attempt {attempt + 1}): {'; '.join(errs)}", flush=True)
        messages += [
            {"role": "assistant", "content": response.content},
            {
                "role": "user",
                "content": "Fix these problems and return the full directions:\n- "
                + "\n- ".join(errs),
            },
        ]
    sys.exit("Couldn't get valid directions after a retry:\n- " + "\n- ".join(errs))


def save_cast(new_cast: dict[str, dict], cast_dir: Path = make_short.CAST_DIR) -> list[Path]:
    """Write new characters to the cast library (an existing file is never overwritten)."""
    written = []
    for name, look in new_cast.items():
        path = cast_dir / f"{name}.json"
        if path.exists():
            continue
        path.write_text(json.dumps(look, indent=2, ensure_ascii=False) + "\n")
        written.append(path)
    return written
