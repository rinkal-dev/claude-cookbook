"""Offline tests for the external-skill options and the crew setup. Run: python -m unittest discover -s tests"""

from __future__ import annotations

import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import config  # noqa: E402
import crew_film  # noqa: E402
import crew_worker  # noqa: E402
import register_skills  # noqa: E402
import setup_crew  # noqa: E402

SKILL_MD = '---\nname: demo-skill\ndescription: "Makes demos."\n---\n\n# Demo\n'


def make_skill(root: Path, skill_md: str = SKILL_MD, extra: dict[str, bytes] | None = None) -> Path:
    d = root / "Demo_Skill"
    d.mkdir()
    (d / "SKILL.md").write_text(skill_md)
    for name, data in (extra or {}).items():
        (d / name).parent.mkdir(parents=True, exist_ok=True)
        (d / name).write_bytes(data)
    return d


class RegisterLimitsTest(unittest.TestCase):
    def test_exclude_patterns_skip_media_but_never_skill_md(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            d = make_skill(Path(tmp), extra={"refs/a.png": b"x", "tools/t.py": b"y"})
            names = [n for n, _ in register_skills.collect_files(d, ["*.png", "SKILL.md"])]
        self.assertEqual(names, ["Demo_Skill/SKILL.md", "Demo_Skill/tools/t.py"])

    def test_too_big_upload_is_reported(self) -> None:
        files = [("s/SKILL.md", SKILL_MD.encode()), ("s/big.png", b"0" * 30_000_000)]
        problems = register_skills.limit_problems(files)
        self.assertEqual(len(problems), 1)
        self.assertIn("over the 30 MB upload limit", problems[0])

    def test_name_and_description_rules(self) -> None:
        def problems(md: str) -> list[str]:
            return register_skills.limit_problems([("s/SKILL.md", md.encode())])

        self.assertEqual(problems(SKILL_MD), [])
        self.assertIn("lowercase", problems(SKILL_MD.replace("demo-skill", "Demo_Skill"))[0])
        self.assertIn("reserved", problems(SKILL_MD.replace("demo-skill", "claude-demo"))[0])
        long_desc = SKILL_MD.replace("Makes demos.", "x" * 1025)
        self.assertIn("1025 chars", problems(long_desc)[0])
        self.assertEqual(len(problems("# no frontmatter\n")), 2)

    def test_skills_dir_accepts_a_skill_or_a_folder_of_skills(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            d = make_skill(Path(tmp))
            self.assertEqual(register_skills.skill_dirs_in(d), [d])
            self.assertEqual(register_skills.skill_dirs_in(Path(tmp)), [d])
            with self.assertRaises(SystemExit):
                register_skills.skill_dirs_in(Path(tmp) / "missing")
            (Path(tmp) / "empty").mkdir()
            with self.assertRaises(SystemExit):
                register_skills.skill_dirs_in(Path(tmp) / "empty")

    def run_main(self, argv: list[str], tmp: Path, cfg: dict) -> tuple[str, mock.MagicMock, dict]:
        cfg_path = tmp / "cfg.json"
        cfg_path.write_text(json.dumps(cfg))
        client = mock.MagicMock()
        client.skills.create.return_value = SimpleNamespace(id="skill_x", display_name="demo")
        out = io.StringIO()
        with (
            mock.patch.object(config, "CONFIG_PATH", config.CONFIG_PATH),
            mock.patch.object(register_skills.anthropic, "Anthropic", return_value=client),
            mock.patch.object(
                sys, "argv", ["register_skills.py", "--config", str(cfg_path), *argv]
            ),
            redirect_stdout(out),
        ):
            register_skills.main()
        return out.getvalue(), client, json.loads(cfg_path.read_text())

    def test_external_skill_dry_run_and_upload_use_the_given_config(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "kits").mkdir()
            d = make_skill(root / "kits", extra={"a.png": b"0" * 31_000_000, "t.py": b"y"})
            out, client, _ = self.run_main(
                ["--skills-dir", str(d), "--dry-run"], root, {"skills": []}
            )
            self.assertIn("WOULD BE REJECTED", out)
            client.skills.create.assert_not_called()

            cfg = {"skills": [], "skill_exclude": ["*.png"]}
            out, client, saved = self.run_main(["--skills-dir", str(root / "kits")], root, cfg)
            sent = [n for n, _ in client.skills.create.call_args.kwargs["files"]]
            self.assertEqual(sent, ["Demo_Skill/SKILL.md", "Demo_Skill/t.py"])
            self.assertEqual(saved["skills"][0]["skill_id"], "skill_x")
            self.assertEqual(saved["skills"][0]["source"], str(d.resolve()))

    def test_real_upload_refuses_an_oversized_skill(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            d = make_skill(root, extra={"a.png": b"0" * 31_000_000})
            with self.assertRaises(SystemExit) as err:
                self.run_main(["--skills-dir", str(d)], root, {"skills": []})
            self.assertIn("cannot be uploaded", str(err.exception))


CREW_MD = """---
name: writer
description: "Writes scripts."
subagent: true
mainAgent: false
tools: [read_file, write_file, run_command, manage_task]
---

Body.
"""


def crew_cfg(skill_folder: Path) -> dict:
    cfg = {
        "kit": {
            "skill_folder": str(skill_folder),
            "original_install_path": "C:/old/path",
            "workdir": str(skill_folder.parent),
            "projects_dir": "/p",
            "character_refs": ["/refs/a"],
            "sfx_folder": None,
            "music_folder": None,
        },
        "agent": {"id": None, "version": None, "name": "Lead", "model": "claude-opus-5-5"},
        "crew": {},
        "environment": {"id": None, "name": "mac"},
        "skills": [{"type": "custom", "skill_id": "skill_1", "version": "latest", "source": "x"}],
    }
    cfg["kit_abs"] = cfg["kit"]
    return cfg


class CrewSetupTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.kit = Path(self.tmp.name) / "kit"
        (self.kit / "agents").mkdir(parents=True)
        (self.kit / "agents" / "writer.md").write_text(CREW_MD)
        (self.kit / "agents" / "notes.md").write_text("---\nname: notes\n---\nnot a subagent\n")

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def test_parses_crew_files_and_maps_tools(self) -> None:
        files = setup_crew.crew_files(self.kit)
        self.assertEqual([p.name for p in files], ["writer.md"])
        member = setup_crew.parse_agent_md(files[0])
        self.assertEqual(member["name"], "writer")
        self.assertEqual(member["description"], "Writes scripts.")
        on = {c["name"] for c in setup_crew.toolset(member["tools"])[0]["configs"] if c["enabled"]}
        self.assertEqual(on, {"read", "glob", "grep", "write", "bash"})  # no edit, no web

    def test_prompts_point_at_the_kit_and_replace_the_old_install_path(self) -> None:
        cfg = crew_cfg(self.kit)
        member = setup_crew.parse_agent_md(self.kit / "agents" / "writer.md")
        body = setup_crew.crew_payload(member, cfg)
        self.assertIn("agents/writer.md", body["system"])
        self.assertIn("C:/old/path, use the master folder", body["system"])
        self.assertIn("Ask CB for them", body["system"])
        self.assertEqual(
            body["skills"], [{"type": "custom", "skill_id": "skill_1", "version": "latest"}]
        )

    def test_lead_rosters_the_crew_and_itself_only(self) -> None:
        lead = setup_crew.lead_payload(crew_cfg(self.kit), ["agent_w"])
        multi = lead["multiagent"]
        self.assertEqual(multi["type"], "multiagent_20261001")
        self.assertEqual(multi["subagents"]["predefined_agents"], ["agent_w", {"type": "self"}])
        self.assertEqual(multi["subagents"]["inline_agents"], {"type": "disabled"})
        self.assertEqual(multi["workflows"]["predefined_agents"], ["agent_w"])
        self.assertIn("end your turn", lead["system"])

    def test_provision_creates_env_crew_then_lead_and_saves_each_step(self) -> None:
        cfg = crew_cfg(self.kit)
        client = mock.MagicMock()
        client.beta.environments.create.return_value = SimpleNamespace(id="env_1")
        client.beta.agents.create.side_effect = [
            SimpleNamespace(id="agent_w", version=1),
            SimpleNamespace(id="agent_lead", version=1),
        ]
        members = [setup_crew.parse_agent_md(self.kit / "agents" / "writer.md")]
        with mock.patch.object(setup_crew, "save_config") as save:
            setup_crew.provision(client, cfg, members)
        self.assertEqual(
            client.beta.environments.create.call_args.kwargs["config"], {"type": "self_hosted"}
        )
        lead_call = client.beta.agents.create.call_args_list[1].kwargs
        self.assertEqual(lead_call["multiagent"]["subagents"]["predefined_agents"][0], "agent_w")
        self.assertEqual(cfg["crew"]["writer"], {"id": "agent_w", "version": 1})
        self.assertEqual((cfg["agent"]["id"], cfg["environment"]["id"]), ("agent_lead", "env_1"))
        self.assertEqual(save.call_count, 3)

        client.beta.agents.update.side_effect = [
            SimpleNamespace(id="agent_w", version=2),
            SimpleNamespace(id="agent_lead", version=2),
        ]
        with mock.patch.object(setup_crew, "save_config"):
            setup_crew.provision(client, cfg, members)
        self.assertEqual(client.beta.environments.create.call_count, 1)
        self.assertEqual(client.beta.agents.update.call_args_list[0].kwargs["version"], 1)


class KitPathsTest(unittest.TestCase):
    def test_relative_kit_paths_resolve_against_the_config_folder_and_are_not_saved(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp).resolve()
            cfg_path = base / "cfg.json"
            kit = {
                "skill_folder": "ricksclips/kit",
                "workdir": "ricksclips",
                "sfx_folder": None,
                "character_refs": ["ricksclips/refs"],
            }
            cfg_path.write_text(json.dumps({"kit": kit}))
            with mock.patch.object(config, "CONFIG_PATH", cfg_path):
                cfg = setup_crew.load_crew_config()
                self.assertEqual(cfg["kit_abs"]["skill_folder"], str(base / "ricksclips" / "kit"))
                self.assertEqual(
                    cfg["kit_abs"]["character_refs"], [str(base / "ricksclips" / "refs")]
                )
                self.assertIsNone(cfg["kit_abs"]["sfx_folder"])
                config.save_config(cfg)
                self.assertEqual(json.loads(cfg_path.read_text()), {"kit": kit})


class WorkerAndFilmTest(unittest.TestCase):
    def test_worker_needs_key_and_environment(self) -> None:
        cfg = crew_cfg(Path(tempfile.gettempdir()) / "kit")
        with self.assertRaises(SystemExit) as err:
            crew_worker.worker_settings(cfg, {})
        self.assertIn("ANTHROPIC_ENVIRONMENT_KEY", str(err.exception))
        with self.assertRaises(SystemExit):
            crew_worker.worker_settings(cfg, {"ANTHROPIC_ENVIRONMENT_KEY": "k"})
        cfg["environment"]["id"] = "env_1"
        self.assertEqual(
            crew_worker.worker_settings(cfg, {"ANTHROPIC_ENVIRONMENT_KEY": "k"})[:2], ("env_1", "k")
        )

    def test_a_film_needs_a_budget(self) -> None:
        with self.assertRaises(SystemExit):
            crew_film.budget(None, {})
        self.assertEqual(
            crew_film.budget(150, {})["max_list_cost"], {"amount": "15000", "currency": "USD"}
        )
        self.assertEqual(
            crew_film.budget(None, {"session_budget_usd": 2})["max_list_cost"]["amount"], "200"
        )

    def test_start_creates_a_capped_session_and_remembers_it(self) -> None:
        cfg = crew_cfg(Path("/kit"))
        cfg["agent"].update(id="agent_lead", version=3)
        cfg["environment"]["id"] = "env_1"
        client = mock.MagicMock()
        client.beta.sessions.create.return_value = SimpleNamespace(id="sesn_1")
        with mock.patch.object(crew_film, "save_config"), redirect_stdout(io.StringIO()):
            self.assertEqual(crew_film.start(client, cfg, "a marathon", 50), "sesn_1")
        kw = client.beta.sessions.create.call_args.kwargs
        self.assertEqual(kw["agent"], {"type": "agent", "id": "agent_lead", "version": 3})
        self.assertEqual(kw["environment_id"], "env_1")
        self.assertEqual(kw["async_tools"], {"type": "enabled"})
        self.assertEqual(kw["budget"]["max_list_cost"]["amount"], "5000")
        self.assertEqual(cfg["last_session"], "sesn_1")


if __name__ == "__main__":
    unittest.main()
