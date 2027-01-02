#!/usr/bin/env python3
"""Turn a voiceover script (story.txt style) into the start of a documentary story script.

    python3 story_import.py story.txt                 # prints the script JSON
    python3 story_import.py story.txt --out story.json

Format read:
    Title                                    first non-empty line (lines before the first section
                                             header are the title and notes, e.g. "Tone: ...")
    [0–7 sec | Quiet, mysterious, slow]      section header: the mood of the lines below
    "Imagine a microphone..."                one spoken line per quoted line ("..." or “...”)
    [Pause: 0.8 sec | Lower your voice]      silence after the previous line; the note directs
                                             the next line's delivery

The result has title, mode "documentary", sections (label, mood) and beats (line, pause_after,
delivery, section). Visual fields (setting, action, who, props, faces) are added afterwards.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

SECTION = re.compile(r"^\[\s*([\d.]+)\s*[-–—]\s*([\d.]+)\s*sec\s*\|\s*(.+?)\s*\]$", re.I)
PAUSE = re.compile(r"^\[\s*pause:\s*([\d.]+)\s*sec(?:\s*\|\s*(.+?))?\s*\]$", re.I)
QUOTED = re.compile(r"^[\"“](.+)[\"”]$")


def parse_story(text: str) -> dict:
    """Parse a voiceover script; raises ValueError listing every line it could not read."""
    title, sections, beats, errors = "", [], [], []
    note = ""  # a pause's note, waiting for the next line
    for n, raw in enumerate(text.splitlines(), 1):
        line = raw.strip()
        if not line:
            continue
        sec, pause, quoted = SECTION.match(line), PAUSE.match(line), QUOTED.match(line)
        if sec:
            sections.append({"label": f"{sec.group(1)}-{sec.group(2)} sec", "mood": sec.group(3)})
        elif pause:
            if not beats:
                errors.append(f"line {n}: a pause before the first spoken line: {line}")
                continue
            beats[-1]["pause_after"] = round(
                beats[-1].get("pause_after", 0) + float(pause.group(1)), 2
            )
            if pause.group(2):
                note = f"{note}. {pause.group(2)}" if note else pause.group(2)
        elif quoted and sections:
            mood = sections[-1]["mood"]
            beats.append(
                {
                    "line": quoted.group(1).strip(),
                    "delivery": f"{mood}. {note}" if note else mood,
                    "section": len(sections) - 1,
                }
            )
            note = ""
        elif quoted and title:  # a spoken line with no [section] above it
            errors.append(f"line {n}: a spoken line before the first [section]: {line}")
        elif not sections:
            title = title or line  # header block: title first, then notes like "Tone: ..."
        else:
            errors.append(f"line {n}: not a section, pause or quoted line: {line}")
    if not beats:
        errors.append("no quoted lines found")
    if errors:
        raise ValueError("Could not read the story:\n- " + "\n- ".join(errors))
    return {"title": title, "mode": "documentary", "sections": sections, "beats": beats}


def main() -> None:
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument("story", type=Path)
    ap.add_argument("--out", type=Path)
    args = ap.parse_args()
    try:
        script = parse_story(args.story.read_text())
    except ValueError as err:
        sys.exit(str(err))
    text = json.dumps(script, indent=2, ensure_ascii=False) + "\n"
    if args.out:
        args.out.write_text(text)
        print(f"{len(script['beats'])} lines -> {args.out}")
    else:
        print(text, end="")


if __name__ == "__main__":
    main()
