"""story_director: Claude picks characters and scenes for an imported story (client mocked)."""

from __future__ import annotations

import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import story_director  # noqa: E402

ms = story_director.make_short
KIT = {
    "catalog": [
        {"puppet": "cast:sheet07/mechanic", "label": "Mechanic", "theme": "Jobs II"},
        {"puppet": "cast:sheet06/scientist", "label": "Scientist", "theme": "Jobs I"},
    ],
    "faces": ["k:standard", "k:surprised", "jawdrop", "sus"],
    "forms": ["standard", "kid"],
    "hair": ["sidePart"],
    "outfits": ["threePiece"],
    "hats": ["fedora"],
    "staches": ["pencil"],
    "beards": ["full"],
}
LIB = {
    "ambassador": {
        "name": "ambassador",
        "description": "US ambassador",
        "build": {"form": "standard"},
    },
    "fred": {"name": "fred", "description": "runner", "shirt": "#e63946"},  # not a drawn card
}


def story(n=3):
    return {
        "title": "The Thing",
        "mode": "documentary",
        "format": "vertical",
        "beats": [
            {
                "line": f"Line number {i}.",
                "pause_after": 0.5,
                "delivery": "quiet",
                "setting": "void",
            }
            for i in range(n)
        ],
    }


def visuals(n=3, **over):
    beat = {
        "who": "tech",
        "with": ["ambassador"],
        "setting": "lab",
        "camera": "auto",
        "action": "think",
        "props": ["bug"],
        "sfx": "none",
        "mood": "suspense",
        "faces": [{"who": "tech", "face": "sus"}],
    }
    out = {
        "palette": {"accent": "#e0b25a", "bg": "#101218"},
        "cast": [
            {
                "name": "ambassador",
                "description": "",
                "reuse": True,
                "puppet": "",
                "height": 1.75,
                "build": {
                    "form": "",
                    "size": "",
                    "outfit": "",
                    "hair": "",
                    "hat": "",
                    "stache": "",
                    "beard": "",
                },
            },
            {
                "name": "tech",
                "description": "Security technician",
                "reuse": False,
                "puppet": "cast:sheet07/mechanic",
                "height": 1.7,
                "build": {
                    "form": "",
                    "size": "",
                    "outfit": "",
                    "hair": "",
                    "hat": "",
                    "stache": "",
                    "beard": "",
                },
            },
        ],
        "beats": [dict(beat) for _ in range(n)],
    }
    out.update(over)
    return out


def reply(data, stop="end_turn"):
    return SimpleNamespace(
        stop_reason=stop, content=[SimpleNamespace(type="text", text=json.dumps(data))]
    )


class DirectStoryTest(unittest.TestCase):
    def setUp(self):
        patcher = mock.patch.object(ms, "kit_problems", return_value=[])
        self.kit_problems = patcher.start()
        self.addCleanup(patcher.stop)

    def test_merges_visuals_without_touching_the_words(self):
        client = mock.Mock()
        client.beta.messages.create.return_value = reply(visuals())
        script, new_cast = story_director.direct_story(client, story(), LIB, KIT)
        for i, b in enumerate(script["beats"]):
            self.assertEqual(b["line"], f"Line number {i}.")
            self.assertEqual(b["pause_after"], 0.5)
            self.assertEqual(b["delivery"], "quiet")
            self.assertEqual(b["setting"], "lab")
            self.assertEqual(b["faces"], {"tech": "sus"})
            self.assertNotIn("camera", b)  # "auto" is left to the renderer
        self.assertEqual(script["cast"], ["ambassador", "tech"])
        self.assertEqual(script["palette"]["accent"], "#e0b25a")
        self.assertEqual(list(new_cast), ["tech"])  # the library character is reused, not re-saved
        self.assertEqual(new_cast["tech"]["puppet"], "cast:sheet07/mechanic")
        self.assertNotIn("build", new_cast["tech"])

    def test_prompt_offers_catalog_and_only_drawn_library_characters(self):
        client = mock.Mock()
        client.beta.messages.create.return_value = reply(visuals())
        story_director.direct_story(client, story(), LIB, KIT)
        kw = client.beta.messages.create.call_args.kwargs
        text = kw["system"] + json.dumps(kw["messages"])
        self.assertIn("Mechanic", text)
        self.assertIn("ambassador", text)
        self.assertNotIn("fred", text)
        self.assertIn("real people", kw["system"].lower())
        schema = kw["output_config"]["format"]["schema"]
        puppet = schema["properties"]["cast"]["items"]["properties"]["puppet"]
        self.assertIn("cast:sheet07/mechanic", puppet["enum"])

    def test_retries_once_with_the_problems(self):
        client = mock.Mock()
        bad = visuals(n=1)  # one beat for a three-line story
        client.beta.messages.create.side_effect = [reply(bad), reply(visuals())]
        script, _ = story_director.direct_story(client, story(), LIB, KIT)
        self.assertEqual(len(script["beats"]), 3)
        retry = client.beta.messages.create.call_args_list[1].kwargs["messages"]
        self.assertIn("3 beats", retry[-1]["content"])

    def test_gives_up_after_the_retry(self):
        client = mock.Mock()
        client.beta.messages.create.return_value = reply(visuals(n=1))
        with self.assertRaises(SystemExit) as stop:
            story_director.direct_story(client, story(), LIB, KIT)
        self.assertIn("3 beats", str(stop.exception))

    def test_new_character_may_not_take_a_library_name(self):
        data = visuals()
        data["cast"][1]["name"] = "fred"
        for b in data["beats"]:
            b["who"], b["faces"] = "fred", []
        client = mock.Mock()
        client.beta.messages.create.return_value = reply(data)
        with self.assertRaises(SystemExit) as stop:
            story_director.direct_story(client, story(), LIB, KIT)
        self.assertIn("fred", str(stop.exception))

    def test_kit_problems_are_sent_back(self):
        self.kit_problems.side_effect = [["cast 'tech': no RicksClips character 'x'"], []]
        client = mock.Mock()
        client.beta.messages.create.return_value = reply(visuals())
        story_director.direct_story(client, story(), LIB, KIT)
        retry = client.beta.messages.create.call_args_list[1].kwargs["messages"]
        self.assertIn("no RicksClips character", retry[-1]["content"])

    def test_empty_shot_drops_who_with_and_faces(self):
        data = visuals()
        data["beats"][0].update({"who": "", "with": [], "faces": [], "camera": "insert"})
        client = mock.Mock()
        client.beta.messages.create.return_value = reply(data)
        script, _ = story_director.direct_story(client, story(), LIB, KIT)
        b = script["beats"][0]
        self.assertEqual(b["camera"], "insert")
        for key in ("who", "with", "faces"):
            self.assertNotIn(key, b)

    def test_refusal_exits(self):
        client = mock.Mock()
        client.beta.messages.create.return_value = reply({}, stop="refusal")
        with self.assertRaises(SystemExit):
            story_director.direct_story(client, story(), LIB, KIT)


@unittest.skipUnless(
    shutil.which("node") and (ROOT / "ricksclips").is_dir(), "needs node and the kit"
)
class RealKitTest(unittest.TestCase):
    def test_directions_pass_the_real_checks_and_schema_lists_the_kit(self):
        kit = ms.kit_library()
        lib = ms.load_cast_library()
        client = mock.Mock()
        client.beta.messages.create.return_value = reply(visuals())
        script, new_cast = story_director.direct_story(client, story(), lib, kit)
        self.assertEqual(ms.validate(script, {**lib, **new_cast}), [])
        schema = client.beta.messages.create.call_args.kwargs["output_config"]["format"]["schema"]
        puppets = schema["properties"]["cast"]["items"]["properties"]["puppet"]["enum"]
        self.assertEqual(len(puppets), 141)  # "" + 140 kit characters
        self.assertFalse(any("sheet04/" in p for p in puppets))


class SaveCastTest(unittest.TestCase):
    def test_writes_new_characters_and_never_overwrites(self):
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp)
        (tmp / "tech.json").write_text('{"keep": true}')
        new = {
            "tech": {"name": "tech", "puppet": "cast:sheet07/mechanic"},
            "kid": {"name": "kid", "puppet": "cast:sheet12/backpack", "height": 1.25},
        }
        written = story_director.save_cast(new, tmp)
        self.assertEqual([p.name for p in written], ["kid.json"])
        self.assertEqual(json.loads((tmp / "tech.json").read_text()), {"keep": True})
        self.assertEqual(json.loads((tmp / "kid.json").read_text())["height"], 1.25)
        self.assertEqual(ms.look_problems("kid", json.loads((tmp / "kid.json").read_text())), [])


if __name__ == "__main__":
    unittest.main()
