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

    def test_pose_port_matches_poses_ts(self) -> None:
        # values worked out by hand from remotion/src/poses.ts
        self.assertEqual(blender_plan.pose_at("idle", 0)["armL"], [0.0, 0.12, -0.15])
        fall = blender_plan.pose_at("fall", 2.0)  # fully fallen
        self.assertAlmostEqual(fall["rootPitch"], -1.45)
        self.assertAlmostEqual(fall["headPitch"], 0.3)
        run = blender_plan.pose_at("run", 0.25 / 1.5)  # quarter cycle: legs at full stride
        self.assertAlmostEqual(run["legL"][0], -0.85)
        self.assertAlmostEqual(run["lean"], 0.22)
        self.assertAlmostEqual(blender_plan.pose_at("sad", 1)["headPitch"], 0.55)
        for action in make_short.ACTIONS:
            blender_plan.pose_at(action, 0.5)  # every story action has a pose
        with self.assertRaises(ValueError):
            blender_plan.pose_at("moonwalk", 0)

    def test_every_frame_has_pose_and_face(self) -> None:
        plan = blender_plan.build_plan(timeline())
        actors = [a for c in plan["camera"] for a in c["actors"].values()]
        self.assertEqual(len(actors), len(plan["camera"]))  # one character, every frame
        self.assertTrue(all("pose" in a and "face" in a for a in actors))
        self.assertEqual(set(blender_plan.EXPRESSIONS), set(make_short.ACTIONS))
        mouths = {a["face"]["mouth"] for a in actors}
        self.assertLessEqual(mouths, set(blender_plan.MOUTHS))

    def test_mouth_talks_during_words_and_rests_between(self) -> None:
        words = [[{"text": "hi", "from": 10, "to": 22}]]
        mouth = [blender_plan.face_at("idle", words, f, f + 1)["mouth"] for f in range(30)]
        self.assertEqual(mouth[5], "smile")  # before the word
        self.assertEqual(mouth[10:13], ["talk"] * 3)  # open ...
        self.assertEqual(mouth[13:16], ["smile"] * 3)  # ... closed, on threes
        self.assertEqual(mouth[25], "smile")  # after the word
        self.assertEqual(blender_plan.face_at("shock", words, 10, 11)["mouth"], "o")  # open already
        silent = blender_plan.face_at("idle", words, 10, 11, talks=False)  # not the speaker
        self.assertEqual(silent["mouth"], "smile")

    def test_blinks_but_not_while_shocked(self) -> None:
        self.assertEqual(blender_plan.face_at("idle", [], 0, 0)["eye"], 0.12)
        self.assertEqual(blender_plan.face_at("idle", [], 10, 10)["eye"], 1.0)
        self.assertEqual(blender_plan.face_at("shock", [], 0, 0)["eye"], 1.35)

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


if __name__ == "__main__":
    unittest.main()


class DocumentaryInBlenderTest(unittest.TestCase):
    """The Blender engine keeps working on documentary scripts (new sets, cameras and props)."""

    def setUp(self):
        import importlib.util
        import json as _json

        root = Path(__file__).resolve().parents[1]
        spec = importlib.util.spec_from_file_location(
            "make_short_bp", root / "skills/story-shorts/scripts/make_short.py"
        )
        ms = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(ms)
        script = _json.loads((root / "skills/story-shorts/examples/the-thing.json").read_text())
        lib = ms.load_cast_library()
        n = len(script["beats"])
        self.tl = ms.build_timeline(script, [1.5] * n, ["a.wav"] * n, {}, lib)

    def test_plan_builds_with_known_sets_and_cameras(self):
        plan = blender_plan.build_plan(self.tl)
        self.assertTrue(
            set(plan["settings"]) <= {"city", "nature", "room", "space", "stage", "void"}
        )
        self.assertEqual(len(plan["camera"]), self.tl["durationInFrames"])

    def test_props_of_an_empty_shot_start_in_the_middle(self):
        plan = blender_plan.build_plan(self.tl)
        self.assertEqual(
            plan["beats"][0]["props"][0]["at"], blender_plan.to_blender((0.0, 0.0, 0.0))
        )
