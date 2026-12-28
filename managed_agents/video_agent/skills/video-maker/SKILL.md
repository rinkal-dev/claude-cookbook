---
name: video-maker
description: Render short MP4 videos (title cards, slideshows, explainers, promos) from a text prompt and optional image/audio assets, using a JSON storyboard and an FFmpeg + Pillow render script. Use when the user asks to make, generate, or render a video or MP4.
---

# Video Maker

Turn a prompt into an MP4 by writing a **storyboard JSON** and running the bundled renderer.

## Workflow

1. **Check dependencies** (they are usually pre-installed by the environment):
   ```bash
   ffmpeg -version | head -1 && python3 -c "import PIL; print('pillow', PIL.__version__)"
   ```
   If missing, install them: `apt-get install -y ffmpeg` (or `sudo apt-get ...`) and `pip install pillow`.

2. **Plan the video** from the prompt: 3–8 scenes, 2–6 s each, short on-screen text
   (≤ 12 words per line, ≤ 3 lines). Pick a consistent palette.

3. **Write the storyboard** to `/tmp/storyboard.json`:
   ```json
   {
     "width": 1280, "height": 720, "fps": 30,
     "output": "/mnt/session/outputs/video.mp4",
     "audio": null,
     "scenes": [
       {"title": "Hello", "subtitle": "A short intro", "duration": 3,
        "bg": "#101828", "fg": "#ffffff", "accent": "#7c3aed"},
       {"title": "Step one", "body": "Explain the idea in one line.", "duration": 4,
        "bg": "#0f766e", "image": "/path/to/optional.png"}
     ]
   }
   ```
   Scene fields: `title` (required), `subtitle`, `body`, `duration` (s, default 3),
   `bg`, `fg`, `accent` (hex colors), `image` (optional path, drawn under the text).
   Top-level `audio` is an optional path to an audio file; it is trimmed to the video length.

4. **Render** (the script path is relative to this skill's directory):
   ```bash
   python3 <skill_dir>/scripts/render_video.py /tmp/storyboard.json
   ```
   The script prints the output path and duration. Rendering a ~30 s 720p video takes seconds.
   For long or 1080p videos, run it in the background and poll, because a single bash call
   has a time limit:
   ```bash
   nohup python3 <skill_dir>/scripts/render_video.py /tmp/storyboard.json > /tmp/render.log 2>&1 &
   ```

5. **Verify** before finishing:
   ```bash
   ffprobe -v error -show_entries format=duration -of csv=p=0 /mnt/session/outputs/video.mp4
   ```

## Rules
- Always write the final MP4 to **`/mnt/session/outputs/`** — only files there are returned to the user.
- Use a descriptive kebab-case filename (e.g. `product-launch-teaser.mp4`).
- Keep one final MP4 in the outputs folder; delete drafts.
- Output is H.264 / yuv420p / `+faststart`, so it plays in browsers and on phones.
