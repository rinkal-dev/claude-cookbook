#!/usr/bin/env bash
# One-time setup for the story-shorts skill (safe to re-run). Installs:
#   - the Remotion renderer's npm packages and its headless Chromium,
#   - the Piper TTS engine and the "amy" voice,
#   - checks ffmpeg/node, which the environment should already provide.
set -euo pipefail
SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
VOICE_DIR="${HOME}/.cache/story-shorts/voices"
VOICE="en_US-amy-medium"
VOICE_URL="https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/en/en_US/amy/medium"

need() { command -v "$1" >/dev/null || { echo "missing: $1 ($2)" >&2; exit 1; }; }
need ffmpeg "apt-get install -y ffmpeg"
need node "apt-get install -y nodejs npm"
need npm "apt-get install -y npm"

python3 -c "import piper" 2>/dev/null || python3 -m pip install -q piper-tts

mkdir -p "$VOICE_DIR"
for ext in onnx onnx.json; do
  [ -s "$VOICE_DIR/$VOICE.$ext" ] || curl -fsSL -o "$VOICE_DIR/$VOICE.$ext" "$VOICE_URL/$VOICE.$ext?download=true"
done

node -e 'process.exit(Number(process.versions.node.split(".")[0]) < 18 ? 1 : 0)' || { echo "Node 18+ required" >&2; exit 1; }

# System libraries headless Chromium needs (names differ between Ubuntu releases).
if command -v apt-get >/dev/null && [ "$(id -u)" = 0 ]; then
  LIBS="libnss3 libdbus-1-3 libatk1.0-0 libatk-bridge2.0-0 libgbm1 libxrandr2 libxkbcommon0
        libxfixes3 libxcomposite1 libxdamage1 libpango-1.0-0 libcairo2 libcups2"
  ASOUND=$(apt-cache show libasound2t64 >/dev/null 2>&1 && echo libasound2t64 || echo libasound2)
  apt-get install -y -qq $LIBS $ASOUND >/dev/null 2>&1 || {
    apt-get update -qq >/dev/null && apt-get install -y -qq $LIBS $ASOUND >/dev/null; }
fi

cd "$SKILL_DIR/remotion"
[ -d node_modules ] || npm ci --no-audit --no-fund --loglevel=error
npx remotion browser ensure >/dev/null

echo "story-shorts ready: node $(node -v), $(ffmpeg -version | head -1 | cut -d' ' -f1-3), voice $VOICE"
