"""Analyze hit vs flop reference videos inside projects/references/.
Extracts objective lighting/contrast/saturation/vignette/edge/motion metrics and
writes labeled contact sheets into sheets/ for direct visual inspection.
Strictly read-only on all external folders.
"""
import json
import math
import os
import pathlib
import subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont

BASE = pathlib.Path(__file__).resolve().parent
REFS = BASE / "refs"
SHEETS = BASE / "sheets"
SHEETS.mkdir(parents=True, exist_ok=True)


def ffprobe_info(path):
    cmd = [
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height,r_frame_rate,nb_frames,duration",
        "-show_entries", "format=duration,size",
        "-of", "json", str(path),
    ]
    d = json.loads(subprocess.run(cmd, capture_output=True, text=True, check=True).stdout)
    st = d["streams"][0]
    fmt = d["format"]
    dur = float(st.get("duration") or fmt.get("duration") or 0)
    num, den = (st.get("r_frame_rate") or "30/1").split("/")
    fps = float(num) / float(den)
    return {
        "w": int(st["width"]),
        "h": int(st["height"]),
        "fps": round(fps, 2),
        "duration_s": round(dur, 2),
        "size_mb": round(int(fmt["size"]) / (1024 * 1024), 1),
    }


def extract_frames(path, dur, n=12, out_w=360, out_h=640):
    frames = []
    # Sample evenly from 3% to 97% of the video
    times = [dur * (0.03 + 0.94 * i / max(n - 1, 1)) for i in range(n)]
    for t in times:
        cmd = [
            "ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(path),
            "-frames:v", "1", "-vf", f"scale={out_w}:{out_h}",
            "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
        ]
        raw = subprocess.run(cmd, capture_output=True, check=True).stdout
        if len(raw) == out_w * out_h * 3:
            frames.append((t, np.frombuffer(raw, np.uint8).reshape(out_h, out_w, 3)))
    return frames


def measure_frame(rgb):
    arr = rgb.astype(np.float32) / 255.0
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    sat = np.where(mx > 1e-4, (mx - mn) / mx, 0.0)
    # Vignette: corner mean / center mean
    h, w = y.shape
    ch, cw = h // 6, w // 6
    corners = np.concatenate([
        y[:ch, :cw].ravel(), y[:ch, -cw:].ravel(),
        y[-ch:, :cw].ravel(), y[-ch:, -cw:].ravel(),
    ])
    center = y[h // 3: 2 * h // 3, w // 3: 2 * w // 3].ravel()
    vig = float(corners.mean() / max(center.mean(), 1e-4))
    # Edge density (simple Sobel-like gradient magnitude)
    gx = np.abs(np.diff(y, axis=1))[:-1, :]
    gy = np.abs(np.diff(y, axis=0))[:, :-1]
    grad = np.sqrt(gx * gx + gy * gy)
    edge_density = float((grad > 0.08).mean())
    # Shadow colour bias (B - R in darkest 25% of pixels)
    dark_mask = y < np.percentile(y, 25)
    cool_shadow = float((b[dark_mask] - r[dark_mask]).mean()) if dark_mask.any() else 0.0
    return {
        "y_mean": float(y.mean()),
        "y_p1": float(np.percentile(y, 1)),
        "y_p5": float(np.percentile(y, 5)),
        "y_p95": float(np.percentile(y, 95)),
        "contrast": float(np.percentile(y, 95) - np.percentile(y, 5)),
        "sat_mean": float(sat.mean()),
        "sat_p90": float(np.percentile(sat, 90)),
        "vig": vig,
        "edge_density": edge_density,
        "cool_shadow": cool_shadow,
    }


def make_sheet(title, frames, out_path, cols=4):
    if not frames:
        return
    h, w, _ = frames[0][1].shape
    tw, th = 270, 480
    rows = math.ceil(len(frames) / cols)
    header = 44
    canvas = Image.new("RGB", (cols * tw, header + rows * th), (24, 22, 26))
    draw = ImageDraw.Draw(canvas)
    draw.text((12, 12), title, fill=(245, 240, 230))
    for i, (t, arr) in enumerate(frames):
        im = Image.fromarray(arr).resize((tw, th), Image.Resampling.LANCZOS)
        x = (i % cols) * tw
        y = header + (i // cols) * th
        canvas.paste(im, (x, y))
        draw.rectangle((x + 4, y + 4, x + 76, y + 26), fill=(0, 0, 0))
        draw.text((x + 10, y + 8), f"{t:5.1f}s", fill=(255, 255, 255))
    canvas.save(out_path, quality=88)


def main():
    results = []
    for bucket in ("flop", "Hit"):
        folder = REFS / bucket
        if not folder.exists():
            continue
        for mp4 in sorted(folder.glob("*.mp4")):
            info = ffprobe_info(mp4)
            frames = extract_frames(mp4, info["duration_s"], n=12, out_w=360, out_h=640)
            ms = [measure_frame(arr) for _, arr in frames]
            agg = {k: round(float(np.mean([m[k] for m in ms])), 4) for k in ms[0]}
            # Also save a contact sheet for every video (easy side-by-side review)
            sheet_name = f"{bucket.lower()}_{mp4.stem}.jpg".replace("(", "_").replace(")", "")
            make_sheet(f"[{bucket.upper()}] {mp4.name} ({info['duration_s']:.1f}s)", frames, SHEETS / sheet_name, cols=4)
            rec = {"bucket": bucket.lower(), "name": mp4.name, "sheet": sheet_name, **info, **agg}
            results.append(rec)
            print(
                f"{bucket:4s} | {mp4.name[:44]:44s} | {info['duration_s']:5.1f}s | "
                f"Y={agg['y_mean']:.3f} p1={agg['y_p1']:.3f} C={agg['contrast']:.3f} "
                f"Sat={agg['sat_mean']:.3f} Vig={agg['vig']:.3f} Edge={agg['edge_density']:.3f} "
                f"CoolSh={agg['cool_shadow']:+.3f}"
            )

    out_json = BASE / "ref_metrics.json"
    out_json.write_text(json.dumps(results, indent=2), encoding="utf-8")
    # Print group means
    for b in ("flop", "hit"):
        sub = [r for r in results if r["bucket"] == b]
        if not sub:
            continue
        keys = ["duration_s", "y_mean", "y_p1", "contrast", "sat_mean", "sat_p90", "vig", "edge_density", "cool_shadow"]
        means = {k: round(float(np.mean([r[k] for r in sub])), 4) for k in keys}
        print(f"\nMEAN [{b.upper()}] (n={len(sub)}): {means}")


if __name__ == "__main__":
    main()
