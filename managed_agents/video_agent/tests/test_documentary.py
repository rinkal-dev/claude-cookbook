"""Documentary mode, RicksClips cast entries and long stories. Run: python -m unittest discover -s tests"""

from __future__ import annotations

import importlib.util
import json
import math
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "skills/story-shorts/scripts"
sys.path.insert(0, str(SCRIPTS))

_spec = importlib.util.spec_from_file_location("make_short_doc", SCRIPTS / "make_short.py")
assert _spec and _spec.loader
make_short = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(make_short)

LIB = {
    "amb": {"name": "amb", "puppet": "cast:business"},
    "kid": {"name": "kid", "build": {"outfit": "suit", "hair": "sidePart"}},
    "fred": {"name": "fred", "shirt": "#e63946", "hair": None},
}


def doc(n=3, words=3, **beat):
    line = " ".join(["word"] * words)
    return {
        "title": "Doc",
        "mode": "documentary",
        "cast": ["amb", "kid"],
        "beats": [{"line": line, "setting": "office", **beat} for _ in range(n)],
    }


class LimitsTest(unittest.TestCase):
    def test_sixty_beats_and_600_words_ok(self):
        self.assertEqual(make_short.validate(doc(60, 10), LIB), [])

    def test_too_many_beats_or_words(self):
        self.assertTrue(make_short.validate(doc(61, 3), LIB))
        script = doc(30, 20)
        script["beats"].append({"line": "one", "setting": "office"})  # 601 words
        self.assertTrue(any("601 words" in e for e in make_short.validate(script, LIB)))


class DocumentaryFieldsTest(unittest.TestCase):
    def test_beats_without_characters_are_fine_in_documentary(self):
        self.assertEqual(
            make_short.validate(doc(props=["seal", "waves"], camera="insert"), LIB), []
        )

    def test_bad_fields(self):
        for beat, needle in (
            ({"pause_after": 6}, "pause_after"),
            ({"pause_after": "long"}, "pause_after"),
            ({"mood": "angry"}, "mood"),
            ({"delivery": 5}, "delivery"),
            ({"who": "amb", "faces": {"kid": "k:surprised"}}, "faces"),
            ({"who": "amb", "faces": {"amb": "bad face!"}}, "faces"),
        ):
            with self.subTest(beat=beat):
                errs = make_short.validate(doc(**beat), LIB)
                self.assertTrue(any(needle in e for e in errs), errs)

    def test_good_faces_and_mood(self):
        s = doc(who="amb", **{"with": ["kid"]}, faces={"amb": "jawdrop", "kid": "k:surprised"})
        s["beats"][0]["mood"] = "suspense"
        s["beats"][0]["pause_after"] = 0.8
        self.assertEqual(make_short.validate(s, LIB), [])

    def test_unknown_mode(self):
        self.assertTrue(
            any("mode" in e for e in make_short.validate({**doc(), "mode": "film"}, LIB))
        )

    def test_short_mode_still_needs_who(self):
        s = doc()
        s["mode"] = "short"
        s["beats"] = [{"line": "hi", "setting": "city"} for _ in range(3)]
        self.assertTrue(any("`who`" in e for e in make_short.validate(s, LIB)))

    def test_existing_examples_still_valid(self):
        for path in (ROOT / "skills/story-shorts/examples").glob("*.json"):
            with self.subTest(path=path.name):
                self.assertEqual(make_short.validate(json.loads(path.read_text())), [])


class CastEntryTest(unittest.TestCase):
    def test_puppet_or_build_needs_no_shirt(self):
        self.assertEqual(make_short.look_problems("amb", LIB["amb"]), [])
        self.assertEqual(make_short.look_problems("kid", LIB["kid"]), [])

    def test_bad_puppet_and_build(self):
        self.assertTrue(make_short.look_problems("x", {"name": "x", "puppet": "business"}))
        self.assertTrue(make_short.look_problems("x", {"name": "x", "build": "suit"}))
        self.assertTrue(make_short.look_problems("x", {"name": "x"}))  # no look at all

    def test_repo_cast_library_loads(self):
        lib = make_short.load_cast_library()
        for name in ("ambassador", "schoolkid", "scout", "technician"):
            self.assertIn(name, lib)


SFX = {k: f"sfx/{k}.wav" for k in ("whoosh", "hit", "pop", "ding", "riser", "boom")}


def tl_for(script, durations=None, lipsync=None, lib=LIB):
    n = len(script["beats"])
    return make_short.build_timeline(
        script, durations or [2.0] * n, [f"a{i}.wav" for i in range(n)], SFX, lib, lipsync
    )


class DocumentaryTimelineTest(unittest.TestCase):
    def test_exact_pauses_and_default_gap(self):
        s = doc(3)
        s["beats"][0]["pause_after"] = 0.8
        tl = tl_for(s)
        self.assertEqual(tl["mode"], "documentary")
        self.assertEqual(tl["beats"][1]["from"], 84)  # 2.0 s + 0.8 s
        self.assertEqual(tl["beats"][2]["from"], 84 + 69)  # 2.0 s + 0.3 s default gap

    def test_calm_cuts_no_default_whoosh(self):
        s = doc(3)
        s["beats"][1]["sfx"] = "boom"
        tl = tl_for(s)
        self.assertEqual(len(tl["cuts"]), 3)  # one shot per beat
        self.assertEqual([c["sfx"] for c in tl["cuts"]], [None, "sfx/boom.wav", None])

    def test_same_camera_and_setting_continues_the_shot(self):
        s = doc(3, camera="push")
        tl = tl_for(s)
        self.assertEqual([c["shot_start"] for c in tl["cuts"]], [0, 0, 0])
        s["beats"][2]["setting"] = "lab"
        self.assertEqual(tl_for(s)["cuts"][2]["shot_start"], tl_for(s)["cuts"][2]["from"])

    def test_shot_goes_on_while_the_scene_is_the_same(self):
        s = doc(4, who="amb")
        s["beats"][1]["camera"] = "close"  # a camera asks for a framing, not a cut
        tl = tl_for(s)
        self.assertEqual([c["shot_start"] for c in tl["cuts"]], [0, 0, 0, 0])
        self.assertEqual(len({c["camera"] for c in tl["cuts"]}), 1)

    def test_new_shot_when_the_setting_or_the_people_change(self):
        s = doc(4, who="amb")
        s["beats"][2]["setting"] = "lab"
        s["beats"][3]["setting"] = "lab"
        s["beats"][3]["with"] = ["kid"]
        cuts = tl_for(s)["cuts"]
        self.assertEqual(cuts[1]["shot_start"], 0)
        self.assertEqual(cuts[2]["shot_start"], cuts[2]["from"])
        self.assertEqual(cuts[3]["shot_start"], cuts[3]["from"])
        self.assertNotEqual(cuts[2]["camera"], cuts[1]["camera"])

    def test_new_shot_when_an_empty_shot_shows_another_prop(self):
        s = doc(3, props=["seal"])
        s["beats"][2]["props"] = ["bug"]
        cuts = tl_for(s)["cuts"]
        self.assertEqual([c["shot_start"] for c in cuts[:2]], [0, 0])
        self.assertEqual(cuts[2]["shot_start"], cuts[2]["from"])

    def test_new_shot_after_twelve_seconds_from_another_angle(self):
        tl = tl_for(doc(8, who="amb"))  # 2.3 s a beat
        starts = sorted({c["shot_start"] for c in tl["cuts"]})
        self.assertEqual(len(starts), 2)
        second = next(c for c in tl["cuts"] if c["shot_start"] == starts[1])
        self.assertEqual(second["from"], starts[1])
        self.assertLessEqual(starts[1], 12 * make_short.FPS)
        self.assertNotEqual(tl["cuts"][0]["camera"], second["camera"])

    def test_mood_from_field_or_delivery(self):
        s = doc(3)
        s["beats"][0]["mood"] = "wonder"
        s["beats"][1]["delivery"] = "Suspenseful, slower"
        tl = tl_for(s)
        self.assertEqual([b["mood"] for b in tl["beats"]], ["wonder", "suspense", "neutral"])

    def test_subtitles_are_whole_sentences(self):
        tl = tl_for(doc(3, words=9))
        self.assertEqual(len(tl["beats"][0]["chunks"]), 1)


class ActorStatesTest(unittest.TestCase):
    def script(self):
        s = doc(3, who="amb", **{"with": ["kid"]})
        s["beats"][0]["speaker"] = "amb"
        s["beats"][1]["faces"] = {"kid": "jawdrop"}
        return s

    def states(self, tl, beat, name):
        actor = next(a for a in tl["beats"][beat]["actors"] if a["name"] == name)
        return [(a, b, tl["cards"][k]) for a, b, k in actor["states"]]

    def test_speaker_mouth_follows_lipsync(self):
        lip = [[(0, 5, "rest"), (5, 9, "O"), (9, 20, "MBP")], None, None]
        tl = tl_for(self.script(), lipsync=lip)
        mouths = [(a, b, st["mouth"]) for a, b, st in self.states(tl, 0, "amb") if st["mouth"]]
        self.assertIn((5, 9, "O"), mouths)
        self.assertIn((9, 20, "MBP"), mouths)
        self.assertTrue(all(st["mouth"] is None for _, _, st in self.states(tl, 0, "kid")))

    def test_estimated_mouth_stops_before_the_written_pause(self):
        s = doc(1, words=3, who="amb", speaker="amb", pause_after=3)
        tl = tl_for(s, durations=[1.0])  # no lip-sync timings: mouth shapes are estimated
        talking = [b for _, b, st in self.states(tl, 0, "amb") if st["mouth"] not in (None, "rest")]
        self.assertTrue(talking)
        self.assertLessEqual(max(talking), 30)  # speech is 1.0 s = 30 frames
        words = tl["beats"][0]["chunks"][0]
        self.assertLessEqual(words[-1]["from"], 30)  # subtitle words follow the speech too
        self.assertEqual(words[-1]["to"], 120)  # and the sentence stays up through the pause

    def test_explicit_face_wins_and_covers_the_beat(self):
        tl = tl_for(self.script())
        kid = self.states(tl, 1, "kid")
        self.assertTrue(all(st["face"] == "jawdrop" for _, _, st in kid))
        self.assertEqual(kid[0][0], 0)
        self.assertEqual(kid[-1][1], tl["beats"][1]["duration"])
        self.assertTrue(all(st["face"] == "k:standard" for _, _, st in self.states(tl, 1, "amb")))

    def test_listeners_blink(self):
        s = self.script()
        tl = tl_for(s, durations=[8.0, 8.0, 8.0])
        closed = [(a, b) for a, b, st in self.states(tl, 1, "amb") if st["blink"] == "closed"]
        self.assertTrue(closed)
        self.assertTrue(all(b - a == make_short.BLINK_FRAMES for a, b in closed))
        kid = [(a, b) for a, b, st in self.states(tl, 2, "kid") if st["blink"] == "closed"]
        self.assertNotEqual(closed[:1], kid[:1])  # staggered per character

    def test_cards_are_unique_states_with_puppet_info(self):
        tl = tl_for(self.script())
        self.assertEqual(tl["cast"]["amb"]["puppet"], "cast:business")
        self.assertEqual(tl["cast"]["kid"]["build"]["outfit"], "suit")
        keys = [k for b in tl["beats"] for a in b["actors"] for _, _, k in a["states"]]
        self.assertEqual(set(keys), set(tl["cards"]))
        for st in tl["cards"].values():
            self.assertEqual(set(st), {"who", "face", "mouth", "blink", "pose"})

    def test_plain_looks_get_no_cards(self):
        s = {"title": "t", "cast": ["fred"], "beats": [
            {"line": "hi", "who": "fred", "action": "idle"} for _ in range(3)]}  # fmt: skip
        tl = tl_for(s)
        self.assertEqual(tl["cards"], {})
        self.assertNotIn("states", tl["beats"][0]["actors"][0])


class PreviewAndSheetTest(unittest.TestCase):
    def test_preview_keeps_the_first_n_beats(self):
        s = doc(10)
        self.assertEqual(len(make_short.preview_script(s, 4)["beats"]), 4)
        self.assertEqual(len(s["beats"]), 10)  # the original is untouched
        self.assertEqual(len(make_short.preview_script(s, 99)["beats"]), 10)

    def test_sheet_adds_key_faces_for_each_drawn_character(self):
        tl = tl_for(doc(3, who="amb"))
        rows = make_short.sheet_rows(tl)
        self.assertEqual([r["who"] for r in rows], ["amb", "kid"])
        labels = [c["label"] for c in rows[0]["cards"]]
        self.assertEqual(labels, [label for label, _ in make_short.SHEET_FACES])
        for c in rows[0]["cards"]:
            self.assertIn(c["key"], tl["cards"])


class ShortModeUnchangedTest(unittest.TestCase):
    def test_comeback_beats_and_cuts(self):
        script = json.loads((ROOT / "skills/story-shorts/examples/comeback.json").read_text())
        tl = tl_for(script, durations=[1.7, 2.2, 2.9, 1.1, 3.4, 2.0, 2.6][: len(script["beats"])])
        self.assertEqual(tl["mode"], "short")
        self.assertEqual(tl["beats"][1]["from"], max(24, math.ceil(1.7 * 30) + 4))
        self.assertTrue(
            all(c["sfx"] for c in tl["cuts"] if c["from"] == tl["beats"][c["beat"]]["from"])
        )
        self.assertTrue(all("shot_start" in c for c in tl["cuts"]))


if __name__ == "__main__":
    unittest.main()
