"""ElevenLabs audio generation over the plain REST API (replaces Fish Audio).

Key lookup order (kept outside source control):
  1. Environment variable ELEVENLABS_API_KEY
  2. First non-empty line of %USERPROFILE%/.elevenlabs_api_key (~/.elevenlabs_api_key)
  3. ELEVENLABS_API_KEY=... line in ./.env or C:/Users/ushas/Downloads/WTFiction/RicksClips_V1.1_1_skill/RicksClips_Skill_V1.1/.env (if created by `npx -y @elevenlabs/cli@latest onboard init`)

Usage (same inputs/outputs as the original Fish Audio script):
    python tools/fish_tts.py <text.txt> <out.mp3> [--voice ID] [--model eleven_multilingual_v2] [--speed 1.0]

Optional ElevenLabs modes (SFX and music):
    python tools/fish_tts.py <prompt.txt> <out.mp3> --mode sfx [--duration 3.0] [--loop]
    python tools/fish_tts.py <prompt.txt> <out.mp3> --mode music [--duration 30.0] [--instrumental]
    Add --dry-run to print the endpoint URL and JSON payload without calling the API.

Note on endpoints:
  - Text-to-speech: POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}
  - Sound effects:  POST https://api.elevenlabs.io/v1/sound-generation
                    (ElevenLabs' official REST route for text-to-sound-effects; there is no /v1/sound-effects/ route)
  - Music:          POST https://api.elevenlabs.io/v1/music

Default TTS voice: "George" (JBFqnCBsd6RMkjVDRZzb, ElevenLabs official default example voice).
"""
import argparse
import json
import os
import pathlib
import sys
import urllib.error
import urllib.parse
import urllib.request

DEFAULT_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb"
RICK = DEFAULT_VOICE_ID  # Backwards-compatible alias

TTS_URL = "https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
SFX_URL = "https://api.elevenlabs.io/v1/sound-generation"
MUSIC_URL = "https://api.elevenlabs.io/v1/music"

DEFAULT_TTS_MODEL = "eleven_multilingual_v2"
DEFAULT_SFX_MODEL = "eleven_text_to_sound_v3"
DEFAULT_MUSIC_MODEL = "music_v1"
DEFAULT_OUTPUT_FORMAT = "mp3_44100_128"

LEGACY_FISH_VOICES = {
    "bf223ba8059343d6b32bc1cbe0b4a586",  # Fish "rick"
    "f8fb3d11726f44849b9ebc07f499abe6",  # Fish "facty"
}
LEGACY_FISH_MODELS = {"s2.1-pro", "s1", "s1-mini", "speech-1.5", "speech-1.6"}


def _read_key_from_dotenv(env_path):
    if not env_path.is_file():
        return ""
    for raw_line in env_path.read_text(encoding="utf-8-sig", errors="replace").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[7:].strip()
        if line.startswith("ELEVENLABS_API_KEY="):
            return line.split("=", 1)[1].strip().strip("\"'")
    return ""


def api_key():
    k = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if k:
        return k
    key_file = pathlib.Path.home() / ".elevenlabs_api_key"
    if key_file.is_file():
        for line in key_file.read_text(encoding="utf-8-sig").splitlines():
            s = line.strip()
            if s:
                return s
    skill_root = pathlib.Path(__file__).resolve().parent.parent
    for env_path in (pathlib.Path.cwd() / ".env", skill_root / ".env"):
        k = _read_key_from_dotenv(env_path)
        if k:
            return k
    sys.exit(
        "No ElevenLabs API key found. Do one of:\n"
        "  1. Put your key on the first line of %USERPROFILE%\\.elevenlabs_api_key (~/.elevenlabs_api_key)\n"
        "  2. Set the ELEVENLABS_API_KEY environment variable\n"
        "  3. Run: npx -y @elevenlabs/cli@latest onboard init"
    )


def _post_audio(url, body, output_format=DEFAULT_OUTPUT_FORMAT, dry_run=False, timeout=600):
    if output_format:
        sep = "&" if "?" in url else "?"
        url = f"{url}{sep}{urllib.parse.urlencode({'output_format': output_format})}"
    if dry_run:
        print(json.dumps({"url": url, "headers": {"xi-api-key": "<ELEVENLABS_API_KEY>", "Content-Type": "application/json", "Accept": "audio/mpeg"}, "body": body}, indent=2))
        return b""
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={
            "xi-api-key": api_key(),
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs API {e.code}: {e.read()[:500].decode('utf-8', 'replace')}")


def generate_tts(
    text,
    voice_id=DEFAULT_VOICE_ID,
    model_id=DEFAULT_TTS_MODEL,
    speed=1.0,
    stability=0.5,
    similarity_boost=0.75,
    output_format=DEFAULT_OUTPUT_FORMAT,
    dry_run=False,
):
    if voice_id in LEGACY_FISH_VOICES:
        sys.exit(f"Voice ID '{voice_id}' is a legacy Fish Audio ID and will not work with ElevenLabs. Omit --voice to use default '{DEFAULT_VOICE_ID}' or pass an ElevenLabs voice ID.")
    if model_id in LEGACY_FISH_MODELS:
        sys.exit(f"Model '{model_id}' is a legacy Fish Audio model and will not work with ElevenLabs. Omit --model to use '{DEFAULT_TTS_MODEL}' (or pass e.g. 'eleven_v3').")
    if not (0.7 <= speed <= 1.2):
        sys.exit(f"ElevenLabs voice_settings.speed must be between 0.7 and 1.2 (got {speed}). Use tools/voice_prep.py atempo for larger speed changes.")
    url = TTS_URL.format(voice_id=urllib.parse.quote(voice_id, safe=""))
    body = {
        "text": text,
        "model_id": model_id,
        "voice_settings": {
            "stability": stability,
            "similarity_boost": similarity_boost,
            "speed": speed,
        },
    }
    return _post_audio(url, body, output_format=output_format, dry_run=dry_run)


def generate_sfx(
    prompt,
    duration_seconds=None,
    loop=False,
    prompt_influence=0.3,
    model_id=DEFAULT_SFX_MODEL,
    output_format=DEFAULT_OUTPUT_FORMAT,
    dry_run=False,
):
    body = {
        "text": prompt,
        "model_id": model_id,
        "prompt_influence": prompt_influence,
    }
    if duration_seconds is not None:
        body["duration_seconds"] = duration_seconds
    if loop:
        body["loop"] = True
    return _post_audio(SFX_URL, body, output_format=output_format, dry_run=dry_run)


def generate_music(
    prompt,
    duration_seconds=None,
    force_instrumental=True,
    model_id=DEFAULT_MUSIC_MODEL,
    output_format=DEFAULT_OUTPUT_FORMAT,
    dry_run=False,
):
    body = {
        "prompt": prompt,
        "model_id": model_id,
        "force_instrumental": force_instrumental,
    }
    if duration_seconds is not None:
        ms = int(round(duration_seconds * 1000))
        if not (3000 <= ms <= 600000):
            sys.exit(f"ElevenLabs music_length_ms must be between 3000 and 600000 ms (got {ms} ms).")
        body["music_length_ms"] = ms
    return _post_audio(MUSIC_URL, body, output_format=output_format, dry_run=dry_run)


def main():
    ap = argparse.ArgumentParser(description="Generate MP3 audio with the ElevenLabs REST API.")
    ap.add_argument("text", help="Path to input UTF-8 text/prompt file.")
    ap.add_argument("out", help="Path to output MP3 file.")
    ap.add_argument("--voice", default=DEFAULT_VOICE_ID, help=f"ElevenLabs voice ID (default: {DEFAULT_VOICE_ID}).")
    ap.add_argument("--model", default=None, help=f"ElevenLabs model ID (default: {DEFAULT_TTS_MODEL} for tts, {DEFAULT_SFX_MODEL} for sfx, {DEFAULT_MUSIC_MODEL} for music).")
    ap.add_argument("--speed", type=float, default=1.0, help="TTS speaking speed, 0.7 to 1.2 (default: 1.0).")
    ap.add_argument("--mode", choices=("tts", "sfx", "music"), default="tts", help="Generation mode (default: tts).")
    ap.add_argument("--duration", type=float, default=None, help="Target duration in seconds (for sfx or music).")
    ap.add_argument("--loop", action="store_true", help="Request seamless looping (sfx mode).")
    ap.add_argument("--instrumental", action="store_true", help="Force instrumental output (music mode).")
    ap.add_argument("--format", default=DEFAULT_OUTPUT_FORMAT, help=f"ElevenLabs output_format query param (default: {DEFAULT_OUTPUT_FORMAT}).")
    ap.add_argument("--dry-run", action="store_true", help="Print request URL and JSON body without calling the API.")
    a = ap.parse_args()

    text = pathlib.Path(a.text).read_text(encoding="utf-8-sig").strip()
    if a.mode == "tts":
        model = a.model or DEFAULT_TTS_MODEL
        data = generate_tts(text, voice_id=a.voice, model_id=model, speed=a.speed, output_format=a.format, dry_run=a.dry_run)
        summary = f"voice={a.voice} model={model} speed={a.speed} format={a.format}"
    elif a.mode == "sfx":
        model = a.model or DEFAULT_SFX_MODEL
        data = generate_sfx(text, duration_seconds=a.duration, loop=a.loop, model_id=model, output_format=a.format, dry_run=a.dry_run)
        summary = f"mode=sfx model={model} duration={a.duration} loop={a.loop} format={a.format}"
    else:
        model = a.model or DEFAULT_MUSIC_MODEL
        data = generate_music(text, duration_seconds=a.duration, force_instrumental=a.instrumental, model_id=model, output_format=a.format, dry_run=a.dry_run)
        summary = f"mode=music model={model} duration={a.duration} instrumental={a.instrumental} format={a.format}"

    if a.dry_run:
        return
    out = pathlib.Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(data)
    print(f"wrote {out} ({len(data)} bytes) {summary}")


if __name__ == "__main__":
    main()
