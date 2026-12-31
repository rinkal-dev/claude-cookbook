"""Offline tests for the Blender plan (no Blender needed). Run: python -m unittest discover -s tests"""

from __future__ import annotations

import importlib.util
import json
import sys
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "skills/story-shorts/scripts"
sys.path.insert(0, str(SCRIPTS))

import blender_plan  # noqa: E402

_spec = importlib.util.spec_from_file_location("make_short_bp", SCRIPTS / "make_short.py")
assert _spec and _spec.loader
make_short = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(make_short)


def timeline(actions=("run", "fall", "celebrate"), fmt="vertical") -> dict:
    script = {
        "title": "T",
        "format": fmt,
        "beats": [
            {"line": "One two three.", "action": a, "setting": s, "props": p, "camera": c}
            for a, s, p, c in zip(  # noqa: B905
                actions,
                ("city", "stage", "city"),
                (["ball"], [], ["trophy", "money", "car", "box", "tree"][:4]),
                ("wide", "close", "orbit"),
            )
        ],
    }
    return make_short.build_timeline(script, [1.0, 1.5, 2.0], ["a.wav"] * 3, {})


class BlenderPlanTest(unittest.TestCase):
    def test_one_camera_entry_per_frame_and_settings_used(self) -> None:
        tl = timeline()
        plan = blender_plan.build_plan(tl)
        self.assertEqual(len(plan["camera"]), tl["durationInFrames"])
        self.assertEqual(plan["frames"], tl["durationInFrames"])
        self.assertEqual(plan["settings"], ["city", "stage"])
        json.dumps(plan)  # must be JSON for Blender

    def test_actions_map_to_character_clips(self) -> None:
        beats = blender_plan.build_plan(timeline())["beats"]
        self.assertEqual(
            [(b["clip"], b["loop"]) for b in beats],
            [("Running", True), ("Death", False), ("Dance", True)],
        )
        self.assertEqual(set(blender_plan.ACTION_CLIPS), set(make_short.ACTIONS))

    def test_run_scrolls_the_world_and_resets_each_beat(self) -> None:
        tl = timeline()
        plan = blender_plan.build_plan(tl)
        b0, b1 = tl["beats"][0], tl["beats"][1]
        last_run = plan["camera"][b0["from"] + b0["duration"] - 1]["scroll"]
        self.assertGreater(last_run, 1.0)
        self.assertEqual(plan["camera"][b1["from"]]["scroll"], 0.0)

    def test_camera_matches_the_remotion_rig_in_blender_axes(self) -> None:
        # wide shot, landscape, after the punch-in: three.js (0.6+t*0.15, 1.7, 6.5) -> (x, -z, y)
        cut = {"camera": "wide", "from": 0}
        c = blender_plan.camera_at(cut, 30, 30, portrait=False, grounded=False)
        self.assertAlmostEqual(c["loc"][1], -6.5, places=2)
        self.assertAlmostEqual(c["loc"][2], 1.7, delta=0.02)
        self.assertEqual(c["target"], (0, -0, 1.1))
        self.assertAlmostEqual(c["fov"], 40)
        first = blender_plan.camera_at(cut, 0, 30, portrait=False, grounded=False)
        self.assertGreater(first["fov"], 40)  # punch-in starts wider

    def test_fall_frames_the_floor_and_props_are_capped(self) -> None:
        tl = timeline()
        plan = blender_plan.build_plan(tl)
        fall = tl["beats"][1]
        late = plan["camera"][fall["from"] + 20]
        self.assertAlmostEqual(late["target"][2], 0.25)
        self.assertLessEqual(len(plan["beats"][2]["props"]), 4)

    def test_stick_style_is_refused(self) -> None:
        tl = timeline()
        tl["style"] = "stick"
        with self.assertRaises(ValueError):
            blender_plan.build_plan(tl)


class EngineOptionTest(unittest.TestCase):
    def test_blender_binary_from_env_or_clear_error(self) -> None:
        with mock.patch.dict("os.environ", {"BLENDER": "/x/blender"}):
            self.assertEqual(make_short.blender_binary(), "/x/blender")
        with (
            mock.patch.dict("os.environ", {}, clear=True),
            mock.patch.object(make_short.shutil, "which", return_value=None),
            mock.patch.object(make_short, "BLENDER_APP", Path("/nope")),
            self.assertRaises(SystemExit) as err,
        ):
            make_short.blender_binary()
        self.assertIn("brew install --cask blender", str(err.exception))

    def test_downloaded_character_must_match_its_checksum(self) -> None:
        resp = mock.MagicMock()
        resp.__enter__.return_value.read.return_value = b"not the robot"
        with (
            mock.patch.dict("os.environ", {}, clear=True),
            mock.patch.object(make_short, "CHARACTER_CACHE", Path("/nonexistent/robot.glb")),
            mock.patch.object(make_short.urllib.request, "urlopen", return_value=resp),
            self.assertRaises(SystemExit) as err,
        ):
            make_short.character_model()
        self.assertIn("checksum", str(err.exception))


if __name__ == "__main__":
    unittest.main()
