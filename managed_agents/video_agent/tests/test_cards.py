"""RicksClips card renderer (Node). Skips without Node or the kit. Run: python -m unittest discover -s tests"""

from __future__ import annotations

import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
CARDS = ROOT / "skills/story-shorts/scripts/cards.mjs"
KIT = ROOT / "ricksclips/RicksClips_V1.1_1_skill/RicksClips_Skill_V1.1/templates"
NODE = shutil.which("node")
CAST = {
    "amb": {"build": {"outfit": "threePiece", "hair": "sidePart", "stache": "pencil"}},
    "tech": {"puppet": "cast:mechanic"},
}


def state(who, face="k:standard", mouth=None, blink=None, pose="stand"):
    return {"who": who, "face": face, "mouth": mouth, "blink": blink, "pose": pose}


def run_cards(job: dict, out: Path) -> subprocess.CompletedProcess:
    path = out / "job.json"
    path.write_text(json.dumps(job))
    return subprocess.run(  # noqa: S603 - test
        [NODE or "node", str(CARDS), str(path), str(out / "cards")], capture_output=True, text=True
    )


@unittest.skipUnless(NODE and KIT.is_dir(), "needs node and the RicksClips kit")
class CardsTest(unittest.TestCase):
    def test_faces_mouths_blinks_and_poses_draw_different_cards(self):
        cards = {
            "a1": state("amb"),
            "a2": state("amb", "k:surprised"),
            "a3": state("amb", "jawdrop"),
            "a4": state("amb", mouth="O"),
            "a5": state("amb", blink="closed"),
            "t1": state("tech", "sus", pose="point_out"),
        }
        with tempfile.TemporaryDirectory() as tmp:
            r = run_cards({"cast": CAST, "cards": cards}, Path(tmp))
            self.assertEqual(r.returncode, 0, r.stderr)
            svgs = {k: (Path(tmp) / "cards" / f"{k}.svg").read_text() for k in cards}
            self.assertEqual(len(set(svgs.values())), len(cards))
            self.assertIn('width="1600" height="3000"', svgs["a1"])
            index = json.loads((Path(tmp) / "cards/index.json").read_text())
            self.assertGreater(index["cast"]["amb"]["px"], 300)

    def test_hat_without_hair_draws(self):
        cast = {"spy": {"build": {"outfit": "suit", "hat": "fedora", "stache": "bushy"}}}
        with tempfile.TemporaryDirectory() as tmp:
            r = run_cards({"cast": cast, "cards": {"s1": state("spy")}}, Path(tmp))
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertTrue((Path(tmp) / "cards/s1.svg").exists())

    def test_unknown_puppet_face_or_hair_fails_with_the_name(self):
        for cast, cards, needle in (
            ({"x": {"puppet": "cast:nobody"}}, {"k": state("x")}, "nobody"),
            ({"x": {"build": {"hair": "nohair"}}}, {"k": state("x")}, "nohair"),
            ({"x": {"build": {"outfit": "nosuit"}}}, {"k": state("x")}, "nosuit"),
            (CAST, {"k": state("tech", "notaface")}, "notaface"),
        ):
            with self.subTest(needle=needle), tempfile.TemporaryDirectory() as tmp:
                r = run_cards({"cast": cast, "cards": cards}, Path(tmp))
                self.assertNotEqual(r.returncode, 0)
                self.assertIn(needle, r.stderr)

    def test_list(self):
        r = subprocess.run([NODE or "node", str(CARDS), "--list"], capture_output=True, text=True)  # noqa: S603
        self.assertEqual(r.returncode, 0, r.stderr)
        lib = json.loads(r.stdout)
        for name in ("mechanic", "backpack", "scout"):
            self.assertIn(name, lib["cast"])
        for face in ("k:standard", "k:surprised", "jawdrop", "sus", "starstruck"):
            self.assertIn(face, lib["faces"])
        self.assertIn("sidePart", lib["hair"])

    def test_catalog_describes_kit_characters_but_no_real_people(self):
        r = subprocess.run([NODE or "node", str(CARDS), "--list"], capture_output=True, text=True)  # noqa: S603
        lib = json.loads(r.stdout)
        by_puppet = {c["puppet"]: c for c in lib["catalog"]}
        self.assertEqual(by_puppet["cast:sheet07/mechanic"]["label"], "Mechanic")
        self.assertEqual(by_puppet["cast:sheet07/mechanic"]["theme"], "Jobs II")
        self.assertEqual(len(lib["catalog"]), 140)  # 15 sheets x 10, minus "Famous figures"
        labels = {c["label"] for c in lib["catalog"]}
        self.assertNotIn("Albert Einstein", labels)
        self.assertIn("einstein", lib["real"])
        self.assertIn("sheet04/einstein", lib["real"])


@unittest.skipUnless(NODE and KIT.is_dir(), "needs node and the RicksClips kit")
class PythonSideTest(unittest.TestCase):
    def setUp(self):
        import importlib.util

        spec = importlib.util.spec_from_file_location(
            "make_short_cards", ROOT / "skills/story-shorts/scripts/make_short.py"
        )
        self.ms = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.ms)

    def test_render_cards_writes_one_svg_per_card_and_paths(self):
        tl = {"cast": {**CAST, "plain": {"shirt": "#ffffff"}},
              "cards": {"a-1": state("amb"), "t-1": state("tech", "jawdrop")}}  # fmt: skip
        with tempfile.TemporaryDirectory() as tmp:
            public = Path(tmp)
            run_dir = public / "run-x"
            run_dir.mkdir()
            self.ms.render_cards(tl, run_dir, public)
            self.assertTrue((run_dir / "cards/a-1.svg").is_file())
            self.assertEqual(tl["card_files"]["t-1"], "run-x/cards/t-1.svg")
            self.assertIn("amb", tl["card_cast"])

    def test_kit_problems_names_unknown_characters_and_faces(self):
        lib = {
            "a": {"name": "a", "puppet": "cast:nobody"},
            "b": {"name": "b", "puppet": "cast:scout"},
        }
        script = {"cast": ["a", "b"], "beats": [{"who": "b", "faces": {"b": "notaface"}}]}
        errs = self.ms.kit_problems(script, lib)
        self.assertTrue(any("nobody" in e for e in errs), errs)
        self.assertTrue(any("notaface" in e for e in errs), errs)
        script = {"cast": ["b"], "beats": [{"who": "b", "faces": {"b": "jawdrop"}}]}
        self.assertEqual(self.ms.kit_problems(script, lib), [])

    def test_kit_problems_names_unknown_build_form_size_and_accessory(self):
        lib = {
            "c": {"name": "c", "build": {"form": "nosuchform", "size": "huge", "acc": "nope"}},
            "d": {"name": "d", "build": {"form": "standard", "size": "fat"}},
        }
        errs = self.ms.kit_problems({"cast": ["c"], "beats": []}, lib)
        for bad in ("nosuchform", "huge", "nope"):
            self.assertTrue(any(bad in e for e in errs), errs)
        self.assertEqual(self.ms.kit_problems({"cast": ["d"], "beats": []}, lib), [])

    def test_probe_draws_each_character_and_reports_failures(self):
        self.assertEqual(self.ms.probe_cards({"amb": {"puppet": "cast:scout", "height": 1.3}}), [])
        errs = self.ms.probe_cards({"x": {"puppet": "cast:nobody"}})
        self.assertTrue(errs and "nobody" in errs[0], errs)

    def test_kit_problems_runs_the_probe_when_names_are_fine(self):
        lib = {"b": {"name": "b", "puppet": "cast:scout"}}
        with mock.patch.object(self.ms, "probe_cards", return_value=["cards.mjs: boom"]) as probe:
            errs = self.ms.kit_problems({"cast": ["b"], "beats": []}, lib)
        probe.assert_called_once()
        self.assertEqual(errs, ["cards.mjs: boom"])

    def test_kit_problems_keeps_real_people_generic(self):
        for puppet in ("cast:einstein", "cast:sheet04/tesla"):
            lib = {"e": {"name": "e", "puppet": puppet}}
            errs = self.ms.kit_problems({"cast": ["e"], "beats": []}, lib)
            self.assertTrue(any("real person" in e for e in errs), errs)


if __name__ == "__main__":
    unittest.main()
