"""story.txt importer tests. Run: python -m unittest discover -s tests"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "skills/story-shorts/scripts"))

import story_import  # noqa: E402

STORY = (ROOT / "story.txt").read_text()

MINI = """My Title

[0-5 sec | Quiet]

“First line.”

[Pause: 0.5 sec]

"Second line."

[5–9 sec | Loud]

[Pause: 1.2 sec | Whisper this]

"Third line."
"""


class ParseStoryTest(unittest.TestCase):
    def setUp(self):
        self.s = story_import.parse_story(STORY)

    def test_title_mode_and_counts(self):
        self.assertEqual(self.s["title"], "The Spy Device That Had No Battery")
        self.assertEqual(self.s["mode"], "documentary")
        self.assertEqual(len(self.s["beats"]), 22)
        self.assertEqual(sum(len(b["line"].split()) for b in self.s["beats"]), 177)

    def test_pauses(self):
        beats = self.s["beats"]
        self.assertTrue(beats[0]["line"].startswith("Imagine a microphone"))
        self.assertEqual(beats[0]["pause_after"], 0.8)
        self.assertEqual(beats[2]["line"], "Without wires.")
        self.assertEqual(beats[2]["pause_after"], 0.8)
        self.assertIn(
            "Lower your voice", beats[3]["delivery"]
        )  # a pause note directs the NEXT line
        self.assertAlmostEqual(sum(b.get("pause_after", 0) for b in beats), 6.2)

    def test_sections_and_delivery(self):
        moods = [s["mood"] for s in self.s["sections"]]
        self.assertEqual(moods[0], "Quiet, mysterious, slow")
        self.assertEqual(moods[-1], "Strong documentary ending")
        self.assertEqual(len(moods), 6)
        self.assertIn("Quiet, mysterious, slow", self.s["beats"][0]["delivery"])
        self.assertEqual(self.s["beats"][0]["section"], 0)
        self.assertEqual(self.s["beats"][-1]["section"], 5)

    def test_quotes_dashes_and_notes(self):
        s = story_import.parse_story(MINI)
        self.assertEqual(s["title"], "My Title")
        self.assertEqual(
            [b["line"] for b in s["beats"]], ["First line.", "Second line.", "Third line."]
        )
        self.assertEqual(s["beats"][0]["pause_after"], 0.5)
        self.assertEqual(
            s["beats"][1]["pause_after"], 1.2
        )  # pause before the next section's first line
        self.assertEqual(s["beats"][2]["delivery"], "Loud. Whisper this")
        self.assertNotIn("pause_after", s["beats"][2])

    def test_unquoted_sentence_is_an_error(self):
        with self.assertRaises(ValueError) as ctx:
            story_import.parse_story(MINI + "\nThis line has no quotes.\n")
        self.assertIn("This line has no quotes.", str(ctx.exception))


class SpokenLineBeforeSectionTest(unittest.TestCase):
    def test_a_quoted_line_before_the_first_section_is_an_error(self):
        with self.assertRaises(ValueError) as err:
            story_import.parse_story('T\n"Lost line."\n[0-7 sec | Quiet]\n"A."\n')
        self.assertIn("Lost line.", str(err.exception))


if __name__ == "__main__":
    unittest.main()
