"""ElevenLabs timestamps, delivery tags, silence trimming and visemes. Run: python -m unittest discover -s tests"""

from __future__ import annotations

import base64
import importlib.util
import json
import math
import os
import shutil
import struct
import subprocess
import tempfile
import unittest
import wave
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
_spec = importlib.util.spec_from_file_location(
    "make_short_vt", ROOT / "skills/story-shorts/scripts/make_short.py"
)
assert _spec and _spec.loader
make_short = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(make_short)


def write_wav(path: Path, lead: float, tone: float, tail: float, rate: int = 22050) -> None:
    """Silence, a 300 Hz tone, silence (16-bit mono)."""
    frames = bytearray()
    for i in range(int((lead + tone + tail) * rate)):
        t = i / rate
        v = int(9000 * math.sin(2 * math.pi * 300 * t)) if lead <= t < lead + tone else 0
        frames += struct.pack("<h", v)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(bytes(frames))


def mp3_bytes(tmp: str, secs: float = 1.0) -> bytes:
    mp3 = Path(tmp) / "tone.mp3"
    subprocess.run(  # noqa: S603 - test fixture
        [shutil.which("ffmpeg") or "ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi",
         "-i", f"sine=f=440:d={secs}", str(mp3)],
        check=True,
    )  # fmt: skip
    return mp3.read_bytes()


def timestamps_reply(audio: bytes, text: str) -> mock.MagicMock:
    n = len(text)
    body = {
        "audio_base64": base64.b64encode(audio).decode(),
        "alignment": {
            "characters": list(text),
            "character_start_times_seconds": [i * 0.05 for i in range(n)],
            "character_end_times_seconds": [(i + 1) * 0.05 for i in range(n)],
        },
    }
    resp = mock.MagicMock()
    resp.__enter__.return_value.read.return_value = json.dumps(body).encode()
    return resp


class TrimSilenceTest(unittest.TestCase):
    def test_cuts_leading_and_trailing_silence(self):
        with tempfile.TemporaryDirectory() as tmp:
            wav = Path(tmp) / "a.wav"
            write_wav(wav, 0.4, 1.0, 0.5)
            start, secs = make_short.trim_silence(wav)
            self.assertAlmostEqual(start, 0.4 - make_short.TRIM_MARGIN, delta=0.01)
            self.assertAlmostEqual(secs, 1.0 + 2 * make_short.TRIM_MARGIN, delta=0.02)
            with wave.open(str(wav)) as w:
                self.assertAlmostEqual(w.getnframes() / w.getframerate(), secs, delta=0.001)

    def test_all_silent_file_is_left_alone(self):
        with tempfile.TemporaryDirectory() as tmp:
            wav = Path(tmp) / "a.wav"
            write_wav(wav, 0.5, 0.0, 0.0)
            self.assertEqual(make_short.trim_silence(wav), (0.0, 0.5))


class VisemesTest(unittest.TestCase):
    def test_letters_map_to_kit_visemes(self):
        align = [(c, i * 0.1, (i + 1) * 0.1) for i, c in enumerate("Mob")]
        runs = make_short.visemes(align, 30)
        self.assertEqual([r[2] for r in runs], ["MBP", "O", "MBP"])
        self.assertEqual(runs[0][:2], (0, 3))

    def test_short_sounds_merge_and_gaps_rest(self):
        align = [("a", 0.0, 0.02), ("b", 0.02, 0.3), (" ", 0.3, 0.6), ("e", 0.6, 0.9)]
        runs = make_short.visemes(align, 30)
        self.assertTrue(all(b - a >= 2 for a, b, _ in runs), runs)
        self.assertIn("rest", [r[2] for r in runs])
        self.assertEqual(runs[-1][2], "E")
        self.assertTrue(set(r[2] for r in runs) <= set(make_short.VISEME_NAMES))

    def test_offset_shifts_runs(self):
        align = [("o", 0.5, 0.8)]
        self.assertEqual(make_short.visemes(align, 30, offset=0.5)[0][:2], (0, 9))


class DeliveryTagTest(unittest.TestCase):
    def test_v3_gets_a_short_tag_others_none(self):
        tag = make_short.delivery_tag("Quiet, mysterious, slow. Lower your voice", "eleven_v3")
        self.assertTrue(tag.startswith("[") and tag.endswith("] "))
        self.assertIn("lower your voice", tag)
        self.assertEqual(make_short.delivery_tag("Quiet", "eleven_multilingual_v2"), "")
        self.assertEqual(make_short.delivery_tag("", "eleven_v3"), "")


@unittest.skipUnless(shutil.which("ffmpeg"), "needs ffmpeg")
class TimestampsRequestTest(unittest.TestCase):
    def test_with_timestamps_v3_and_tag_alignment_stripped(self):
        with tempfile.TemporaryDirectory() as tmp:
            audio = mp3_bytes(tmp)
            tag = make_short.delivery_tag("Curious", "eleven_v3")
            resp = timestamps_reply(audio, tag + "Hi there.")
            with (
                mock.patch.object(make_short.urllib.request, "urlopen", return_value=resp) as op,
                mock.patch.dict(os.environ, {"ELEVENLABS_MODEL": "", "ELEVENLABS_VOICE_ID": ""}),
            ):
                secs, align = make_short.narrate_elevenlabs(
                    "Hi there.", "k", Path(tmp) / "b.wav", delivery="Curious"
                )
            req = op.call_args.args[0]
            self.assertIn("/with-timestamps?", req.full_url)
            body = json.loads(req.data)
            self.assertEqual(body["model_id"], "eleven_v3")
            self.assertEqual(body["text"], tag + "Hi there.")
            self.assertEqual("".join(c for c, _, _ in align), "Hi there.")
            self.assertGreater(secs, 0.5)

    def test_timestamps_rejected_falls_back_to_plain(self):
        with tempfile.TemporaryDirectory() as tmp:
            audio = mp3_bytes(tmp)
            err = make_short.urllib.error.HTTPError("u", 422, "no", {}, None)
            err.read = lambda: b'{"detail":"unsupported"}'  # type: ignore[method-assign]
            plain = mock.MagicMock()
            plain.__enter__.return_value.read.return_value = audio
            with mock.patch.object(
                make_short.urllib.request, "urlopen", side_effect=[err, plain]
            ) as op:
                secs, align = make_short.narrate_elevenlabs("Hi.", "k", Path(tmp) / "b.wav")
            self.assertIsNone(align)
            self.assertNotIn("with-timestamps", op.call_args_list[1].args[0].full_url)
            self.assertGreater(secs, 0.5)


if __name__ == "__main__":
    unittest.main()
