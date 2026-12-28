#!/usr/bin/env python3
"""Render an MP4 from a storyboard JSON (Pillow draws frames, FFmpeg encodes).

Usage: python3 render_video.py storyboard.json
"""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
import textwrap
from pathlib import Path

from PIL import Image, ImageColor, ImageDraw, ImageFont

FONT_CANDIDATES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
]
FADE = 0.4  # seconds of fade in/out per scene


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in FONT_CANDIDATES:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default(size=size)


def draw_centered(
    draw: ImageDraw.ImageDraw, lines: list[str], font, fill, width: int, y: int, gap: int
) -> int:
    for line in lines:
        left, top, right, bottom = draw.textbbox((0, 0), line, font=font)
        draw.text(((width - (right - left)) / 2, y), line, font=font, fill=fill)
        y += int(bottom - top) + gap
    return y


def render_scene(scene: dict, width: int, height: int, out: Path) -> None:
    bg = ImageColor.getrgb(scene.get("bg", "#111827"))
    fg = ImageColor.getrgb(scene.get("fg", "#ffffff"))
    accent = ImageColor.getrgb(scene.get("accent", "#7c3aed"))
    img = Image.new("RGB", (width, height), bg)

    if scene.get("image"):
        pic = Image.open(scene["image"]).convert("RGB")
        pic.thumbnail((width, height))
        overlay = Image.new("RGB", (width, height), bg)
        overlay.paste(pic, ((width - pic.width) // 2, (height - pic.height) // 2))
        img = Image.blend(img, overlay, 0.55)

    draw = ImageDraw.Draw(img)
    title_font = load_font(height // 9)
    sub_font = load_font(height // 20)
    chars = max(12, width // (height // 22))

    title = textwrap.wrap(scene["title"], width=max(10, chars // 2))[:3]
    sub = textwrap.wrap(scene.get("subtitle", ""), width=chars)[:2]
    body = textwrap.wrap(scene.get("body", ""), width=chars)[:3]

    y = int(height * 0.32) - (len(title) - 1) * height // 18
    y = draw_centered(draw, title, title_font, fg, width, y, gap=height // 40)
    bar_w = width // 8
    draw.rectangle([(width - bar_w) // 2, y + 10, (width + bar_w) // 2, y + 16], fill=accent)
    y += height // 20
    y = draw_centered(draw, sub, sub_font, fg, width, y, gap=height // 60)
    draw_centered(draw, body, sub_font, fg, width, y + height // 40, gap=height // 60)
    img.save(out)


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg not found: install it (apt-get install -y ffmpeg) and retry.")

    board = json.loads(Path(sys.argv[1]).read_text())
    width, height = int(board.get("width", 1280)), int(board.get("height", 720))
    fps = int(board.get("fps", 30))
    scenes = board.get("scenes") or []
    if not scenes:
        sys.exit("storyboard has no scenes")
    output = Path(board.get("output", "/mnt/session/outputs/video.mp4"))
    output.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        cmd = ["ffmpeg", "-y", "-loglevel", "error"]
        filters, labels, total = [], [], 0.0
        for i, scene in enumerate(scenes):
            frame = Path(tmp) / f"scene_{i:03d}.png"
            render_scene(scene, width, height, frame)
            dur = float(scene.get("duration", 3))
            total += dur
            cmd += ["-loop", "1", "-framerate", str(fps), "-t", f"{dur}", "-i", str(frame)]
            fade = min(FADE, dur / 3)
            filters.append(
                f"[{i}:v]format=yuv420p,fade=t=in:st=0:d={fade},"
                f"fade=t=out:st={dur - fade}:d={fade},setsar=1[v{i}]"
            )
            labels.append(f"[v{i}]")
        filters.append(f"{''.join(labels)}concat=n={len(scenes)}:v=1:a=0[vout]")

        maps = ["-map", "[vout]"]
        if board.get("audio"):
            cmd += ["-i", board["audio"]]
            maps += ["-map", f"{len(scenes)}:a", "-c:a", "aac", "-b:a", "192k", "-t", f"{total}"]

        cmd += [
            "-filter_complex",
            ";".join(filters),
            *maps,
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "20",
            "-pix_fmt",
            "yuv420p",
            "-r",
            str(fps),
            "-movflags",
            "+faststart",
            str(output),
        ]
        subprocess.run(cmd, check=True)  # noqa: S603 - argv list, no shell; paths come from the storyboard

    print(f"Rendered {output} ({total:.1f}s, {width}x{height}@{fps}fps)")


if __name__ == "__main__":
    main()
