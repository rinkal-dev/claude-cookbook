"""Offline tests for the ElevenLabs / Piper voice choice. Run: python -m unittest discover -s tests"""

from __future__ import annotations

import base64
import importlib.util
import json
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
_spec = importlib.util.spec_from_file_location(
    "make_short_voice", ROOT / "skills/story-shorts/scripts/make_short.py"
)
assert _spec and _spec.loader
make_short = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(make_short)


class PickVoiceTest(unittest.TestCase):
    def setUp(self) -> None:
        self.home = tempfile.TemporaryDirectory()
        patches = [
            mock.patch.dict(os.environ, {}, clear=False),
            mock.patch.object(make_short.Path, "home", return_value=Path(self.home.name)),
        ]
        for p in patches:
            p.start()
            self.addCleanup(p.stop)
        os.environ.pop("ELEVENLABS_API_KEY", None)
        self.addCleanup(self.home.cleanup)

    def test_no_key_uses_piper(self) -> None:
        self.assertEqual(make_short.pick_voice("auto"), ("piper", ""))

    def test_forcing_elevenlabs_without_a_key_stops_with_help(self) -> None:
        with self.assertRaises(SystemExit) as err:
            make_short.pick_voice("elevenlabs")
        self.assertIn("ELEVENLABS_API_KEY", str(err.exception))

    def test_key_from_env_or_home_file(self) -> None:
        (Path(self.home.name) / ".elevenlabs_api_key").write_text("\n  file-key \n")
        self.assertEqual(make_short.pick_voice("auto"), ("elevenlabs", "file-key"))
        os.environ["ELEVENLABS_API_KEY"] = "env-key"
        self.assertEqual(make_short.pick_voice("auto"), ("elevenlabs", "env-key"))
        self.assertEqual(make_short.pick_voice("piper"), ("piper", ""))


@unittest.skipUnless(shutil.which("ffmpeg"), "needs ffmpeg")
class NarrateElevenLabsTest(unittest.TestCase):
    def test_request_shape_and_wav_length(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            mp3 = Path(tmp) / "tone.mp3"
            subprocess.run(  # noqa: S603 - test fixture
                [
                    shutil.which("ffmpeg") or "ffmpeg",
                    "-y",
                    "-loglevel",
                    "error",
                    "-f",
                    "lavfi",
                    "-i",
                    "sine=f=440:d=1.5",
                    str(mp3),
                ],
                check=True,
            )
            resp = mock.MagicMock()  # the timestamps endpoint answers JSON with base64 audio
            resp.__enter__.return_value.read.return_value = json.dumps(
                {"audio_base64": base64.b64encode(mp3.read_bytes()).decode(), "alignment": None}
            ).encode()
            with (
                mock.patch.object(make_short.urllib.request, "urlopen", return_value=resp) as op,
                mock.patch.dict(
                    os.environ, {"ELEVENLABS_VOICE_ID": "voice_x", "ELEVENLABS_MODEL": ""}
                ),
            ):
                secs, _ = make_short.narrate_elevenlabs("Hello there.", "k123", Path(tmp) / "b.wav")
            req = op.call_args.args[0]
            self.assertEqual(
                req.full_url,
                "https://api.elevenlabs.io/v1/text-to-speech/voice_x/with-timestamps?output_format=mp3_44100_128",
            )
            self.assertEqual(req.get_header("Xi-api-key"), "k123")
            body = json.loads(req.data)
            self.assertEqual(body["text"], "Hello there.")
            self.assertEqual(body["model_id"], "eleven_v3")
            self.assertAlmostEqual(secs, 1.5, delta=0.1)

    def test_api_error_stops_with_offline_hint(self) -> None:
        err = make_short.urllib.error.HTTPError("u", 401, "no", {}, None)
        err.read = lambda: b'{"detail":"invalid key"}'  # type: ignore[method-assign]
        with (
            mock.patch.object(make_short.urllib.request, "urlopen", side_effect=err),
            tempfile.TemporaryDirectory() as tmp,
            self.assertRaises(SystemExit) as stop,
        ):
            make_short.narrate_elevenlabs("Hi.", "bad", Path(tmp) / "b.wav")
        self.assertIn("401", str(stop.exception))
        self.assertIn("--voice piper", str(stop.exception))


if __name__ == "__main__":
    unittest.main()
