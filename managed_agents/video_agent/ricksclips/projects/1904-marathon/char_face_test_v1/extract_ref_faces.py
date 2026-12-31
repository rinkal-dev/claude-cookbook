"""Extract crisp character/face reference crops from projects/references/refs/ (READ-ONLY)
into projects/1904-marathon/char_face_test_v1/ref_crops/ for visual study.
"""
import pathlib
import subprocess
from PIL import Image, ImageDraw

OUT = pathlib.Path(__file__).resolve().parent / "ref_crops"
OUT.mkdir(parents=True, exist_ok=True)
REFS = pathlib.Path(__file__).resolve().parents[2] / "references" / "refs"

# (label, rel_path, timestamp_s) — timestamps chosen directly from our contact sheets!
SAMPLES = [
    ("HIT: Railroads (bowler/hat, clean smirk)", "Hit/Why_Perfect_Railroads_Don_t_Work(1080p).mp4", 46.5),
    ("HIT: Railroads (shocked/sweat, clean)", "Hit/Why_Perfect_Railroads_Don_t_Work(1080p).mp4", 29.8),
    ("HIT: Railroads (crowd lineup unified)", "Hit/Why_Perfect_Railroads_Don_t_Work(1080p).mp4", 35.4),
    ("HIT: Hole in Train (top hat furious)", "Hit/Why_He_Drilled_a_Hole_In_The_Train(1080p).mp4", 24.4),
    ("HIT: Tree Hates You (happy/calm)", "Hit/This_Tree_Hates_You(1080p).mp4", 37.0),
    ("HIT: Tree Hates You (shocked/sad)", "Hit/This_Tree_Hates_You(1080p).mp4", 25.3),
    ("HIT: Instinct (sheriff deadpan)", "Hit/The_Instinct_That_Makes_You_Crash(1080p).mp4", 52.6),
    ("HIT: Drivers (desk smirk, KF1 ref)", "Hit/Why_Drivers_Started_Filming_The_Road(1080p).mp4", 33.8),
    ("HIT: Mann Gulch (unified runners/crew)", "Hit/The_Match_That_Saved_Him_From_the_Mann_Gulch_Fire(1080p).mp4", 29.1),
    ("HIT: WWI Tree (exhausted/strained)", "Hit/The_Strangest_Tree_of_World_War_I(1080p).mp4", 59.0),
    ("FLOP: 29 Years (stiff flat grin)", "flop/The_Soldier_Who_Fought_for_29_Years(1080p).mp4", 27.6),
    ("FLOP: Sub Toilet (cramped giant head)", "flop/The_Toilet_That_Sank_a_Submarine(1080p).mp4", 32.6),
]

TW, TH = 360, 640
COLS = 4
ROWS = (len(SAMPLES) + COLS - 1) // COLS
HEADER = 44
canvas = Image.new("RGB", (COLS * TW, ROWS * (TH + 30) + HEADER), (22, 20, 24))
draw = ImageDraw.Draw(canvas)
draw.text((14, 14), "REF CHARACTER / FACE / EXPRESSION STUDY — 10 HITS vs 2 FLOPS (READ-ONLY SOURCE)", fill=(245, 238, 224))

for i, (label, rel, t) in enumerate(SAMPLES):
    src = REFS / rel
    if not src.exists():
        print("MISSING:", src)
        continue
    tmp = OUT / f"_tmp_{i}.png"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", str(src),
         "-frames:v", "1", "-vf", f"scale={TW}:{TH}", str(tmp)],
        check=True,
    )
    im = Image.open(tmp).convert("RGB")
    tmp.unlink()
    x = (i % COLS) * TW
    y = HEADER + (i // COLS) * (TH + 30)
    canvas.paste(im, (x, y))
    bar_col = (140, 42, 42) if label.startswith("FLOP") else (38, 92, 58)
    draw.rectangle((x, y + TH, x + TW, y + TH + 28), fill=bar_col)
    draw.text((x + 6, y + TH + 7), f"{label} ({t:.1f}s)", fill=(255, 255, 255))
    print(f"extracted {i+1}/{len(SAMPLES)}: {label}")

out_sheet = OUT / "ref_faces_hits_vs_flops.png"
canvas.save(out_sheet)
print("saved:", out_sheet, canvas.size)
