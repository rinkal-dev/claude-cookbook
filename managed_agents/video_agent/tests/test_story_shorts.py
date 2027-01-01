"""Offline tests for the story-shorts pipeline logic. Run: python -m unittest discover -s tests"""

from __future__ import annotations

import copy
import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import config  # noqa: E402
import register_skills  # noqa: E402
import run_video_agent  # noqa: E402

_spec = importlib.util.spec_from_file_location(
    "make_short", ROOT / "skills/story-shorts/scripts/make_short.py"
)
assert _spec and _spec.loader
make_short = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(make_short)

EXAMPLE = json.loads((ROOT / "skills/story-shorts/examples/comeback.json").read_text())
SFX = {k: f"sfx/{k}.wav" for k in make_short.SFX_RECIPES}


class ValidateTest(unittest.TestCase):
    def test_examples_are_valid(self) -> None:
        for path in (ROOT / "skills/story-shorts/examples").glob("*.json"):
            self.assertEqual(make_short.validate(json.loads(path.read_text())), [], path.name)

    def test_reports_every_problem(self) -> None:
        bad = copy.deepcopy(EXAMPLE)
        bad["style"] = "anime"
        bad["beats"][0]["action"] = "dance"
        bad["beats"][1]["props"] = ["sword"]
        bad["beats"][2]["line"] = " ".join(["word"] * 30)
        errors = make_short.validate(bad)
        self.assertEqual(len(errors), 4, errors)

    def test_too_few_beats(self) -> None:
        self.assertTrue(make_short.validate({"title": "x", "beats": [{"line": "a"}]}))


class TimelineTest(unittest.TestCase):
    def setUp(self) -> None:
        n = len(EXAMPLE["beats"])
        durations = [1.2, 3.4, 2.0, 3.9, 2.4, 0.8, 3.0][:n]
        audio = [f"run-x/beat-{i}.wav" for i in range(n)]
        self.tl = make_short.build_timeline(EXAMPLE, durations, audio, SFX)

    def test_beats_are_contiguous_and_fill_the_video(self) -> None:
        cursor = 0
        for beat in self.tl["beats"]:
            self.assertEqual(beat["from"], cursor)
            cursor += beat["duration"]
        self.assertEqual(cursor, self.tl["durationInFrames"])

    def test_cuts_tile_each_beat_with_no_repeated_angle(self) -> None:
        cuts = self.tl["cuts"]
        self.assertEqual(cuts[0]["from"], 0)
        for a, b in zip(cuts, cuts[1:], strict=False):
            self.assertEqual(a["from"] + a["duration"], b["from"])
            self.assertNotEqual(a["camera"], b["camera"])
        self.assertEqual(cuts[-1]["from"] + cuts[-1]["duration"], self.tl["durationInFrames"])
        self.assertGreater(len(cuts), len(self.tl["beats"]))  # long beats were split

    def test_requested_camera_and_sfx_are_used(self) -> None:
        first_cut_of = {c["beat"]: c for c in reversed(self.tl["cuts"])}
        self.assertEqual(first_cut_of[1]["camera"], "close")
        self.assertEqual(first_cut_of[4]["sfx"], "sfx/boom.wav")

    def test_captions_stay_inside_their_beat_and_mark_emphasis(self) -> None:
        for beat in self.tl["beats"]:
            words = [w for chunk in beat["chunks"] for w in chunk]
            self.assertEqual([w["text"] for w in words], beat["line"].split())
            self.assertTrue(all(0 <= w["from"] < w["to"] <= beat["duration"] for w in words))
            self.assertTrue(all(len(c) <= 3 for c in beat["chunks"]))
        first = [w for c in self.tl["beats"][0]["chunks"] for w in c]
        self.assertEqual([w["text"] for w in first if w["emphasis"]], ["slowest"])

    def test_format_sets_resolution(self) -> None:
        land = dict(EXAMPLE, format="landscape")
        tl = make_short.build_timeline(land, [1.0] * 7, [""] * 7, SFX)
        self.assertEqual((tl["width"], tl["height"]), (1920, 1080))


class UploadAndEnvironmentTest(unittest.TestCase):
    def test_node_modules_and_render_scratch_are_not_uploaded(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp) / "demo"
            for rel in (
                "SKILL.md",
                "remotion/src/a.ts",
                "remotion/node_modules/x/index.js",
                "remotion/public/run-1/beat.wav",
            ):
                (d / rel).parent.mkdir(parents=True, exist_ok=True)
                (d / rel).write_text("x")
            names = [n for n, _ in register_skills.collect_files(d)]
        self.assertEqual(names, ["demo/SKILL.md", "demo/remotion/src/a.ts"])

    def test_changed_environment_config_creates_a_new_environment(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            cfg_path = Path(tmp) / "agent_config.json"
            cfg_path.write_text(config.CONFIG_PATH.read_text())
            client = mock.MagicMock()
            client.beta.environments.create.side_effect = [
                SimpleNamespace(id="env_1"),
                SimpleNamespace(id="env_2"),
            ]
            client.beta.agents.create.return_value = SimpleNamespace(id="agent_1", version=1)
            client.beta.agents.update.return_value = SimpleNamespace(id="agent_1", version=2)
            with (
                mock.patch.object(config, "CONFIG_PATH", cfg_path),
                mock.patch.object(run_video_agent, "local_skill_dirs", return_value=[]),
            ):
                run_video_agent.ensure_ready(client, config.load_config())
                run_video_agent.ensure_ready(client, config.load_config())  # unchanged: no-op
                self.assertEqual(client.beta.environments.create.call_count, 1)

                cfg = config.load_config()
                cfg["environment"]["packages"]["pip"].append("numpy")
                config.save_config(cfg)
                run_video_agent.ensure_ready(client, config.load_config())
                self.assertEqual(client.beta.environments.create.call_count, 2)
                self.assertEqual(config.load_config()["environment"]["id"], "env_2")


class RenderTest(unittest.TestCase):
    def test_npx_is_started_by_its_full_path(self):
        # On Windows npx is npx.cmd, which subprocess cannot start by the bare name "npx".
        npx = r"C:\Program Files\nodejs\npx.cmd"
        with (
            mock.patch.object(make_short.shutil, "which", return_value=npx) as which,
            mock.patch.object(make_short, "run") as run,
        ):
            make_short.render(Path("props.json"), Path("out.mp4"))
        which.assert_called_with("npx")
        self.assertEqual(run.call_args.args[0][0], npx)


if __name__ == "__main__":
    unittest.main()
