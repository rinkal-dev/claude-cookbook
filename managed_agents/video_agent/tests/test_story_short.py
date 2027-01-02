"""Offline tests for ./make-short's story writer (Claude is mocked)."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import story_short  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]


def reply(script: dict, stop: str = "end_turn") -> SimpleNamespace:
    return SimpleNamespace(
        stop_reason=stop, content=[SimpleNamespace(type="text", text=json.dumps(script))]
    )


def beat(line: str, **kw: object) -> dict:
    base = {
        "line": line,
        "setting": "city",
        "action": "idle",
        "camera": "auto",
        "props": [],
        "sfx": "whoosh",
        "emphasis": [],
    }
    return base | kw


GOOD = {
    "title": "Tiny Chef",
    "palette": {"accent": "#ffd23f", "kit": "#2a9d8f"},
    "beats": [
        beat("This cat opened a bakery.", action="point", props=["house"]),
        beat("Nobody bought a single loaf.", action="sad", camera="close", sfx="hit"),
        beat("Then she baked fish bread.", action="celebrate", sfx="ding", emphasis=["fish"]),
    ],
}


class SchemaTest(unittest.TestCase):
    def test_schema_enums_match_the_renderer(self) -> None:
        props = story_short.story_schema()["properties"]["beats"]["items"]["properties"]
        self.assertEqual(props["action"]["enum"], list(story_short.make_short.ACTIONS))
        self.assertEqual(props["camera"]["enum"], ["auto", *story_short.make_short.CAMERAS])

    def test_a_schema_shaped_script_passes_validation_after_clean(self) -> None:
        script = story_short.clean(json.loads(json.dumps(GOOD))) | {"style": "3d"}
        self.assertEqual(story_short.make_short.validate(script), [])
        self.assertNotIn("camera", script["beats"][0])  # "auto" removed
        self.assertEqual(script["beats"][1]["camera"], "close")


class WriteStoryTest(unittest.TestCase):
    def test_request_uses_structured_output_and_fallbacks(self) -> None:
        client = mock.MagicMock()
        client.beta.messages.create.return_value = reply(GOOD)
        script = story_short.write_story(client, "a cat bakery", 10, "stick", "square")
        kw = client.beta.messages.create.call_args.kwargs
        self.assertEqual(kw["model"], "claude-opus-5-5")
        self.assertEqual(kw["output_config"]["format"]["type"], "json_schema")
        self.assertEqual(kw["fallbacks"], "default")
        self.assertIn("~32 words", kw["messages"][0]["content"])
        self.assertEqual((script["style"], script["format"]), ("stick", "square"))

    def test_invalid_script_is_retried_with_the_errors(self) -> None:
        bad = GOOD | {"beats": GOOD["beats"][:2]}  # too few beats
        client = mock.MagicMock()
        client.beta.messages.create.side_effect = [reply(bad), reply(GOOD)]
        script = story_short.write_story(client, "x", 10, "3d", "vertical")
        self.assertEqual(len(script["beats"]), 3)
        retry_msgs = client.beta.messages.create.call_args_list[1].kwargs["messages"]
        self.assertIn("3-60 beats", retry_msgs[-1]["content"])

    def test_refusal_exits_cleanly(self) -> None:
        client = mock.MagicMock()
        client.beta.messages.create.return_value = reply({}, stop="refusal")
        with self.assertRaises(SystemExit):
            story_short.write_story(client, "x", 10, "3d", "vertical")


class StoryImportTest(unittest.TestCase):
    def test_story_txt_becomes_a_valid_documentary_script(self) -> None:
        script = story_short.script_from_story(ROOT / "story.txt", "vertical")
        self.assertEqual(script["mode"], "documentary")
        self.assertEqual(len(script["beats"]), 22)
        self.assertTrue(all(b["setting"] == "void" for b in script["beats"]))
        self.assertEqual(script["beats"][0]["pause_after"], 0.8)
        self.assertEqual(story_short.make_short.validate(script), [])

    def test_unreadable_story_exits_with_the_reason(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bad = Path(tmp) / "s.txt"
            bad.write_text("Title\n[0-5 sec | Calm]\nno quotes here\n")
            with self.assertRaises(SystemExit) as stop:
                story_short.script_from_story(bad, "vertical")
            self.assertIn("no quotes here", str(stop.exception))


class DirectedStoryTest(unittest.TestCase):
    def test_story_is_directed_by_claude_and_new_characters_are_saved(self) -> None:
        directed = {"title": "T", "beats": []}
        with (
            mock.patch.object(story_short, "require_credentials"),
            mock.patch.object(story_short.make_short, "kit_library", return_value={"k": 1}),
            mock.patch.object(
                story_short.story_director,
                "direct_story",
                return_value=(directed, {"tech": {"name": "tech"}}),
            ) as direct,
            mock.patch.object(
                story_short.story_director, "save_cast", return_value=[Path("cast/tech.json")]
            ) as save,
            mock.patch.object(story_short.anthropic, "Anthropic"),
        ):
            script = story_short.story_script(ROOT / "story.txt", "vertical", direct=True)
        self.assertIs(script, directed)
        plain = direct.call_args.args[1]
        self.assertEqual(len(plain["beats"]), 22)  # the imported story goes to the director
        self.assertEqual(direct.call_args.args[3], {"k": 1})
        save.assert_called_once_with({"tech": {"name": "tech"}})

    def test_no_direct_keeps_plain_sets_without_calling_claude(self) -> None:
        with mock.patch.object(story_short.story_director, "direct_story") as direct:
            script = story_short.story_script(ROOT / "story.txt", "vertical", direct=False)
        direct.assert_not_called()
        self.assertTrue(all(b["setting"] == "void" for b in script["beats"]))

    def test_missing_kit_exits_before_calling_claude(self) -> None:
        with (
            mock.patch.object(story_short, "require_credentials"),
            mock.patch.object(
                story_short.make_short,
                "kit_library",
                side_effect=RuntimeError("RicksClips kit not found"),
            ),
            mock.patch.object(story_short.story_director, "direct_story") as direct,
        ):
            with self.assertRaises(SystemExit) as stop:
                story_short.story_script(ROOT / "story.txt", "vertical", direct=True)
        self.assertIn("kit not found", str(stop.exception))
        direct.assert_not_called()


if __name__ == "__main__":
    unittest.main()
