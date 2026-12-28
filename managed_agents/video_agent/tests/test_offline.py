"""Offline tests (no API calls). Run: python -m unittest discover -s tests"""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import config  # noqa: E402
import register_skills  # noqa: E402
import run_video_agent  # noqa: E402


class SkillsForApiTest(unittest.TestCase):
    def test_strips_local_keys_and_keeps_both_types(self) -> None:
        cfg = {
            "skills": [
                {
                    "type": "custom",
                    "skill_id": "skill_1",
                    "version": "latest",
                    "source": "skills/video-maker",
                },
                {"type": "anthropic", "skill_id": "pptx"},
            ]
        }
        self.assertEqual(
            config.skills_for_api(cfg),
            [
                {"type": "custom", "skill_id": "skill_1", "version": "latest"},
                {"type": "anthropic", "skill_id": "pptx"},
            ],
        )

    def test_rejects_bad_entries(self) -> None:
        for bad in ({"type": "other", "skill_id": "x"}, {"type": "custom"}):
            with self.assertRaises(ValueError):
                config.skills_for_api({"skills": [bad]})


class RegisterSkillsTest(unittest.TestCase):
    def run_register(
        self, initial_skills: list[dict[str, str]]
    ) -> tuple[list[dict[str, str]], mock.MagicMock]:
        with tempfile.TemporaryDirectory() as tmp:
            cfg_path = Path(tmp) / "agent_config.json"
            cfg_path.write_text(json.dumps({"skills": initial_skills}))
            client = mock.MagicMock()
            client.skills.create.return_value = SimpleNamespace(
                id="skill_new", display_name="video-maker"
            )
            client.skills.versions.create.return_value = SimpleNamespace(id="skillver_2")
            with (
                mock.patch.object(config, "CONFIG_PATH", cfg_path),
                mock.patch.object(register_skills.anthropic, "Anthropic", return_value=client),
                mock.patch.object(sys, "argv", ["register_skills.py"]),
            ):
                register_skills.main()
            return json.loads(cfg_path.read_text())["skills"], client

    def test_first_upload_creates_and_keeps_extra_entries(self) -> None:
        skills, client = self.run_register([{"type": "anthropic", "skill_id": "pptx"}])
        names = [n for c in client.skills.create.call_args_list for n, _ in c.kwargs["files"]]
        self.assertIn("story-shorts/SKILL.md", names)
        self.assertIn("video-maker/SKILL.md", names)
        self.assertIn("video-maker/scripts/render_video.py", names)
        self.assertEqual(skills[0], {"type": "anthropic", "skill_id": "pptx"})
        self.assertEqual(skills[1]["skill_id"], "skill_new")

    def test_second_upload_creates_version(self) -> None:
        existing = {
            "type": "custom",
            "skill_id": "skill_old",
            "version": "latest",
            "source": "skills/video-maker",
        }
        skills, client = self.run_register([existing])
        for call in client.skills.create.call_args_list:  # other skill folders may be new
            names = [n for n, _ in call.kwargs["files"]]
            self.assertFalse(any(n.startswith("video-maker/") for n in names))
        self.assertEqual(client.skills.versions.create.call_args.args[0], "skill_old")
        video_maker = [e for e in skills if e.get("source") == "skills/video-maker"]
        self.assertEqual([e["skill_id"] for e in video_maker], ["skill_old"])


class EnsureReadyTest(unittest.TestCase):
    """The one-command flow: set up on first run, skip when nothing changed, re-upload when a skill changes."""

    def make_client(self) -> mock.MagicMock:
        client = mock.MagicMock()
        client.skills.create.return_value = SimpleNamespace(
            id="skill_new", display_name="video-maker"
        )
        client.skills.versions.create.return_value = SimpleNamespace(id="skillver_2")
        client.beta.environments.create.return_value = SimpleNamespace(id="env_1")
        client.beta.agents.create.return_value = SimpleNamespace(id="agent_1", version=1)
        client.beta.agents.update.return_value = SimpleNamespace(id="agent_1", version=2)
        return client

    def test_first_run_then_noop_then_change(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            cfg_path = Path(tmp) / "agent_config.json"
            cfg_path.write_text(config.CONFIG_PATH.read_text())
            skill_dir = Path(tmp) / "skills" / "demo"
            skill_dir.mkdir(parents=True)
            (skill_dir / "SKILL.md").write_text("---\nname: demo\ndescription: d\n---\n")
            client = self.make_client()
            with (
                mock.patch.object(config, "CONFIG_PATH", cfg_path),
                mock.patch.object(run_video_agent, "local_skill_dirs", return_value=[skill_dir]),
            ):
                run_video_agent.ensure_ready(client, config.load_config())
                client.skills.create.assert_called_once()
                client.beta.environments.create.assert_called_once()
                client.beta.agents.create.assert_called_once()

                run_video_agent.ensure_ready(client, config.load_config())  # nothing changed
                client.skills.versions.create.assert_not_called()
                client.beta.agents.update.assert_not_called()

                (skill_dir / "SKILL.md").write_text("---\nname: demo\ndescription: changed\n---\n")
                run_video_agent.ensure_ready(client, config.load_config())
                client.skills.versions.create.assert_called_once()
                client.beta.agents.update.assert_called_once()
                self.assertEqual(config.load_config()["agent"]["version"], 2)


class HandleEventTest(unittest.TestCase):
    def test_idle_requires_action_keeps_streaming_end_turn_stops(self) -> None:
        client = mock.MagicMock()

        def idle(t: str) -> SimpleNamespace:
            return SimpleNamespace(
                type="session.status_idle", stop_reason=SimpleNamespace(type=t), stop_details=None
            )

        self.assertIsNone(run_video_agent.handle(client, "s", idle("requires_action")))
        self.assertEqual(run_video_agent.handle(client, "s", idle("end_turn")), "end_turn")

    def test_ask_is_denied_when_unattended(self) -> None:
        client = mock.MagicMock()
        ev = SimpleNamespace(
            type="agent.tool_use",
            id="sevt_1",
            name="bash",
            input={"command": "ls"},
            evaluated_permission="ask",
        )
        with mock.patch.object(sys.stdin, "isatty", return_value=False):
            run_video_agent.handle(client, "sesn_1", ev)
        sent = client.beta.sessions.events.send.call_args.kwargs["events"][0]
        self.assertEqual(
            sent, {"type": "user.tool_confirmation", "tool_use_id": "sevt_1", "result": "deny"}
        )


if __name__ == "__main__":
    unittest.main()
