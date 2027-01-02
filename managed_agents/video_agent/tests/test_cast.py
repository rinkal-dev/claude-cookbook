"""Offline tests for the cast library and who/with/speaker. Run: python -m unittest discover -s tests"""

from __future__ import annotations

import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "skills/story-shorts/scripts"
sys.path.insert(0, str(SCRIPTS))
sys.path.insert(0, str(ROOT))

import blender_plan  # noqa: E402

_spec = importlib.util.spec_from_file_location("make_short_cast", SCRIPTS / "make_short.py")
assert _spec and _spec.loader
make_short = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(make_short)

LIB = {
    "fred": {"name": "fred", "shirt": "#e63946", "hair": "#4a2f1d", "body": "standard",
             "height": 1.6, "voice": "voice-fred"},
    "maya": {"name": "maya", "shirt": "#7b4bd6", "hair": None, "body": "thin", "height": 1.5},
    "rex": {"name": "rex", "shirt": "#1c7ed6", "hair": "#e8c547", "body": "fat", "height": 1.8},
}  # fmt: skip


def beat(**kw) -> dict:
    return {"line": "One two three.", "action": "idle", "setting": "city", **kw}


def script(beats: list[dict], cast: list[str] | None = ("fred", "maya", "rex")) -> dict:
    s = {"title": "T", "beats": beats}
    if cast is not None:
        s["cast"] = list(cast)
    return s


class CastLibraryTest(unittest.TestCase):
    def write(self, folder: Path, name: str, look: dict | str) -> None:
        text = look if isinstance(look, str) else json.dumps(look)
        (folder / f"{name}.json").write_text(text)

    def test_starter_cast_loads(self) -> None:
        lib = make_short.load_cast_library()
        self.assertGreaterEqual(set(lib), {"fred", "maya", "coach", "rex"})
        self.assertIsNone(lib["coach"]["hair"])  # bald is allowed

    def test_bad_files_are_refused_with_every_problem(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)
            self.write(d, "ok", {"name": "ok", "shirt": "#112233"})
            self.write(d, "wrongname", {"name": "other", "shirt": "#112233"})
            self.write(d, "badbits", {"name": "badbits", "shirt": "red", "hair": "brown",
                                      "body": "huge", "height": 3})  # fmt: skip
            self.write(d, "broken", "{not json")
            with self.assertRaises(SystemExit) as err:
                make_short.load_cast_library(d)
        msg = str(err.exception)
        for part in ("match the file name", "`shirt`", "`hair`", "`body`", "`height`",
                     "broken.json: not valid JSON"):  # fmt: skip
            self.assertIn(part, msg)

    def test_good_folder_loads(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            self.write(Path(tmp), "ok", {"name": "ok", "shirt": "#112233", "hair": None})
            self.assertEqual(list(make_short.load_cast_library(Path(tmp))), ["ok"])


class CastRulesTest(unittest.TestCase):
    def errors(self, s: dict) -> list[str]:
        return make_short.cast_problems(s, LIB)

    def test_valid_cast_story(self) -> None:
        s = script(
            [
                beat(who="fred"),
                beat(who="rex", **{"with": ["fred", "maya"]}, speaker="rex"),
                beat(who="maya", speaker="narrator", props=["ball", "box", "car", "tree"]),
            ]
        )
        self.assertEqual(self.errors(s), [])

    def test_no_cast_means_no_who(self) -> None:
        self.assertEqual(self.errors(script([beat()], cast=None)), [])
        self.assertIn("need a top-level `cast`", self.errors(script([beat(who="fred")], None))[0])

    def test_cast_list_rules(self) -> None:
        self.assertIn("1-6 different", self.errors(script([], cast=[]))[0])
        self.assertIn("1-6 different", self.errors(script([], cast=["fred", "fred"]))[0])
        self.assertIn("no character 'zed'", self.errors(script([], cast=["zed"]))[0])

    def test_beat_rules(self) -> None:
        cases = {
            "`who` must be one of": beat(),
            "at most 2": beat(who="fred", **{"with": ["maya", "rex", "fred"]}),
            "other cast members": beat(who="fred", **{"with": ["fred"]}),
            "a character in the shot": beat(who="fred", speaker="rex"),
            "share 4 spots": beat(who="fred", **{"with": ["rex"]}, props=["ball"] * 4),
        }
        for expected, b in cases.items():
            with self.subTest(expected):
                errs = self.errors(script([b]))
                self.assertTrue(any(expected in e for e in errs), errs)

    def test_validate_loads_the_library_when_needed(self) -> None:
        s = script([beat(who="fred")] * 3, cast=["fred"])
        with mock.patch.object(make_short, "load_cast_library", return_value=LIB) as load:
            self.assertEqual(make_short.validate(s), [])
        load.assert_called_once()

    def test_examples_validate(self) -> None:
        for path in (ROOT / "skills/story-shorts/examples").glob("*.json"):
            with self.subTest(path.name):
                self.assertEqual(make_short.validate(json.loads(path.read_text())), [])


class CastTimelineTest(unittest.TestCase):
    def timeline(self) -> dict:
        s = script(
            [
                beat(who="fred", action="run"),
                beat(
                    who="rex",
                    **{"with": ["fred", "maya"]},
                    action="shock",
                    speaker="maya",
                    props=["ball"],
                ),  # fmt: skip
                beat(who="maya", **{"with": ["rex"]}, action="wave", speaker="maya"),
            ]
        )
        return make_short.build_timeline(s, [1.0, 1.0, 1.0], ["a.wav"] * 3, {}, LIB)

    def test_actors_positions_reactions_and_talking(self) -> None:
        tl = self.timeline()
        b1 = tl["beats"][1]["actors"]
        self.assertEqual([a["name"] for a in b1], ["rex", "fred", "maya"])
        self.assertEqual(b1[0]["pos"], [0, 0, 0])
        self.assertEqual([a["action"] for a in b1], ["shock", "shock", "shock"])  # they react
        self.assertEqual([a["talks"] for a in b1], [False, False, True])  # only the speaker
        self.assertLess(b1[1]["yaw"] * b1[1]["pos"][0], 0)  # companions turn toward the middle
        self.assertLess(b1[2]["yaw"] * b1[2]["pos"][0], 0)
        self.assertEqual(tl["beats"][2]["actors"][1]["action"], "idle")  # a wave: they wait
        self.assertEqual(tl["beats"][0]["actors"][0]["talks"], False)  # narrator line

    def test_looks_come_from_the_library(self) -> None:
        cast = self.timeline()["cast"]
        self.assertEqual(set(cast), {"fred", "maya", "rex"})
        self.assertEqual(cast["maya"], {"shirt": "#7b4bd6", "hair": None, "body": "thin",
                                        "height": 1.5})  # fmt: skip
        self.assertNotIn("voice", cast["fred"])

    def test_without_cast_one_hero_who_talks(self) -> None:
        tl = make_short.build_timeline(script([beat()], None), [1.0], ["a.wav"], {})
        self.assertEqual(list(tl["cast"]), [make_short.HERO])
        self.assertEqual(tl["cast"]["hero"]["shirt"], tl["palette"]["kit"])
        self.assertTrue(tl["beats"][0]["actors"][0]["talks"])

    def test_blender_plan_places_everyone_and_frees_prop_spots(self) -> None:
        tl = self.timeline()
        plan = blender_plan.build_plan(tl)
        b1 = tl["beats"][1]
        frame = plan["camera"][b1["from"] + 5]
        self.assertEqual(set(frame["actors"]), {"rex", "fred", "maya"})
        self.assertAlmostEqual(frame["actors"]["fred"]["loc"][0], 1.3)  # three x -> Blender x
        self.assertAlmostEqual(frame["actors"]["fred"]["loc"][1], 0.25)  # three z -> -Blender y
        self.assertEqual(set(plan["camera"][0]["actors"]), {"fred"})  # others are off stage
        prop = plan["beats"][1]["props"][0]
        self.assertEqual(prop["at"], blender_plan.to_blender(blender_plan.PROP_SLOTS[2]))
        self.assertEqual(plan["cast"], tl["cast"])

    def test_only_the_speaker_lip_syncs_in_blender(self) -> None:
        s = script([beat(who="fred", **{"with": ["maya", "rex"]}, speaker="maya")] * 3)
        tl = make_short.build_timeline(s, [1.0, 1.0, 1.0], ["a.wav"] * 3, {}, LIB)
        frames = blender_plan.build_plan(tl)["camera"]
        talking = {
            n for f in frames for n, a in f["actors"].items() if a["face"]["mouth"] == "talk"
        }
        self.assertEqual(talking, {"maya"})


class SpeakerVoiceTest(unittest.TestCase):
    def test_character_voice_id_goes_into_the_request(self) -> None:
        seen = []

        def fake_urlopen(req, timeout):  # noqa: ARG001
            seen.append(req.full_url)
            raise make_short.urllib.error.URLError("offline test")

        with (
            mock.patch.object(make_short.urllib.request, "urlopen", fake_urlopen),
            self.assertRaises(SystemExit),
        ):
            make_short.narrate_elevenlabs("Hi.", "k", Path("/nonexistent/x.wav"), "voice-fred")
        with (
            mock.patch.dict("os.environ", {}, clear=True),
            mock.patch.object(make_short.urllib.request, "urlopen", fake_urlopen),
            self.assertRaises(SystemExit),
        ):
            make_short.narrate_elevenlabs("Hi.", "k", Path("/nonexistent/x.wav"))
        self.assertIn("/text-to-speech/voice-fred/with-timestamps?", seen[0])
        self.assertIn(f"/text-to-speech/{make_short.ELEVENLABS_VOICE}/with-timestamps?", seen[1])


class StorySchemaTest(unittest.TestCase):
    def test_cast_adds_required_who_with_speaker(self) -> None:
        import story_short

        plain = story_short.story_schema()
        self.assertNotIn("who", plain["properties"]["beats"]["items"]["properties"])
        beat_schema = story_short.story_schema(["fred", "rex"])["properties"]["beats"]["items"]
        self.assertEqual(beat_schema["properties"]["who"]["enum"], ["fred", "rex"])
        self.assertEqual(beat_schema["properties"]["speaker"]["enum"], ["narrator", "fred", "rex"])
        self.assertIn("speaker", beat_schema["required"])
        brief = story_short.cast_brief(["fred"], {"fred": {"description": "Underdog."}})
        self.assertIn("- fred: Underdog.", brief)


if __name__ == "__main__":
    unittest.main()
