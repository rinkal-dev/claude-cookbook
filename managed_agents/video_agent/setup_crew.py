"""Create (or update) a crew of Managed Agents from a skill kit's agents/*.md, plus a lead that runs them.

    python setup_crew.py --dry-run                     # print what would be created
    python setup_crew.py                               # create or update everything
    python setup_crew.py --config other_config.json

Reads ricks_config.json by default. Upload the skill first (register_skills.py --config ...);
re-run this after the skill or the crew files change. Everything runs on a self-hosted environment:
the agents think at Anthropic, every tool call runs on this machine (start crew_worker.py).
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import anthropic
import config
from config import ROOT, load_config, save_config, skills_for_api
from dotenv import load_dotenv

DEFAULT_CONFIG = ROOT / "ricks_config.json"

# The kit's agent files name another app's tools; these are the agent_toolset equivalents.
TOOL_MAP = {
    "read_file": ("read", "glob", "grep"),
    "write_file": ("write",),
    "edit_file": ("edit",),
    "run_command": ("bash",),
}


def parse_agent_md(path: Path) -> dict[str, Any]:
    """name, description and tools from a crew file's frontmatter."""
    lines = path.read_text(encoding="utf-8").splitlines()
    if not lines or lines[0].strip() != "---":
        raise ValueError(f"{path} has no frontmatter")
    meta: dict[str, Any] = {}
    for line in lines[1:]:
        if line.strip() == "---":
            break
        key, sep, value = line.partition(":")
        if sep:
            meta[key.strip()] = value.strip()
    tools = meta.get("tools", "").strip("[]")
    return {
        "name": meta.get("name") or path.stem,
        "description": meta.get("description", "").strip("\"'"),
        "tools": [t.strip() for t in tools.split(",") if t.strip()],
        "file": path.name,
    }


def crew_files(skill_folder: Path) -> list[Path]:
    """agents/*.md that declare a subagent (the kit marks them `subagent: true`)."""
    return sorted(
        p
        for p in (skill_folder / "agents").glob("*.md")
        if "subagent: true" in p.read_text(encoding="utf-8")
    )


def toolset(kit_tools: list[str] | None) -> list[dict[str, Any]]:
    """agent_toolset_20260401 with only the mapped tools on (all file/bash tools when None). Web off."""
    if kit_tools is None:
        enabled = {t for names in TOOL_MAP.values() for t in names}
    else:
        enabled = {t for name in kit_tools for t in TOOL_MAP.get(name, ())}
    every = ("bash", "read", "write", "edit", "glob", "grep", "web_fetch", "web_search")
    return [
        {
            "type": "agent_toolset_20260401",
            "default_config": {"enabled": False, "permission_policy": {"type": "auto"}},
            "configs": [{"name": n, "enabled": n in enabled} for n in every],
        }
    ]


KIT_PATH_KEYS = ("skill_folder", "workdir", "projects_dir", "sfx_folder", "music_folder")


def resolve_kit(kit: dict[str, Any], base: Path) -> dict[str, Any]:
    """Kit paths in the config are relative to the config file's folder; make them absolute."""
    out = dict(kit)
    for key in KIT_PATH_KEYS:
        if out.get(key):
            out[key] = str((base / out[key]).resolve())
    out["character_refs"] = [str((base / r).resolve()) for r in kit.get("character_refs", [])]
    return out


def load_crew_config() -> dict[str, Any]:
    """load_config() with the kit paths made absolute (they are saved back unchanged)."""
    cfg = load_config()
    cfg["kit_abs"] = resolve_kit(cfg["kit"], config.CONFIG_PATH.parent)
    return cfg


def paths_note(kit: dict[str, Any]) -> str:
    refs = "\n".join(f"  - {r}" for r in kit.get("character_refs", []))
    sounds = (
        f"- Sound effects: {kit['sfx_folder']}\n- Music: {kit['music_folder']}"
        if kit.get("sfx_folder") and kit.get("music_folder")
        else "- The SFX and music folders are not set yet (the kit's <YOUR_SFX_FOLDER> and "
        "<YOUR_MUSIC_FOLDER>). Ask CB for them before the sound stage."
    )
    return f"""Paths on this machine:
- Kit master folder (the source of truth, with every image, template and tool): {kit["skill_folder"]}
  Wherever a kit file names {kit["original_install_path"]}, use the master folder. Run kit tools from it.
- Episodes and projects: {kit["projects_dir"]}
- Character reference images (approved views and sheets); match every character to them:
{refs}
- This workspace's workflow and gates: {kit["workdir"]}/AGENTS.md
{sounds}
The kit's files name another app's tools: read_file = read, write_file = write,
edit_file = edit, run_command = bash. manage_task does not exist here; skip it."""


def lead_system(kit: dict[str, Any]) -> str:
    return f"""You lead the Ricks Clips animation crew for CB, the user.
Before any work, read SKILL.md and CB_RULES.md in the kit master folder, and AGENTS.md. Follow the
skill's pipeline and its token rules.

Gates: whenever the skill or AGENTS.md says to wait for CB's OK, stop. Tell CB in a short message
what to review, with the file paths, and end your turn; CB's reply arrives as the next message.
Steps the skill lists as needing no OK, you just do.

Crew: your roster is the kit's crew agents under their kit names. Delegate only at the stages the
skill names, one self-contained brief per task (template: agents/STRETCH_BUILDER_BRIEF.txt) with the
paths, what is locked and the gate it must pass; they do not see this conversation. When a stage has
many similar pieces at once (several stretches, sets or places), start a workflow run that gives
each piece to the right crew agent. Do quick checks and single fixes yourself. The GPU renders one
job at a time.

{paths_note(kit)}"""


def crew_system(member: dict[str, Any], kit: dict[str, Any]) -> str:
    return f"""You are the {member["name"]} on the Ricks Clips crew.
Your full role is in agents/{member["file"]} in the kit master folder: read it first and follow it,
together with your slice of the rules (rules/dept/) when the role names one. Then do exactly the task
in your brief and report in at most 25 lines: the result, the files, what you checked, what is open.

{paths_note(kit)}"""


def crew_payload(member: dict[str, Any], cfg: dict[str, Any]) -> dict[str, Any]:
    return {
        "name": member["name"],
        "description": member["description"],
        "model": cfg["agent"]["model"],
        "system": crew_system(member, cfg["kit_abs"]),
        "tools": toolset(member["tools"]),
        "skills": skills_for_api(cfg),
    }


def lead_payload(cfg: dict[str, Any], crew_ids: list[str]) -> dict[str, Any]:
    return {
        "name": cfg["agent"]["name"],
        "description": "Plans and runs a Ricks Clips short end to end and stops at CB's gates.",
        "model": cfg["agent"]["model"],
        "system": lead_system(cfg["kit_abs"]),
        "tools": toolset(None),
        "skills": skills_for_api(cfg),
        "multiagent": {
            "type": "multiagent_20261001",
            "subagents": {
                "type": "enabled",
                "predefined_agents": [*crew_ids, {"type": "self"}],
                "inline_agents": {"type": "disabled"},
            },
            "workflows": {
                "type": "enabled",
                "predefined_agents": crew_ids,
                "inline_agents": {"type": "disabled"},
            },
        },
    }


def environment_payload(cfg: dict[str, Any]) -> dict[str, Any]:
    return {"name": cfg["environment"]["name"], "config": {"type": "self_hosted"}}


def create_or_update(
    client: anthropic.Anthropic, entry: dict[str, Any], body: dict[str, Any]
) -> None:
    if entry.get("id"):
        agent = client.beta.agents.update(entry["id"], version=entry["version"], **body)
        print(f"Updated {body['name']} -> v{agent.version}")
    else:
        agent = client.beta.agents.create(**body)
        print(f"Created {body['name']}: {agent.id}")
    entry["id"], entry["version"] = agent.id, agent.version


def provision(client: anthropic.Anthropic, cfg: dict[str, Any], members: list[dict]) -> None:
    """Saves the config after every step, so a failure part-way never leaves untracked agents."""
    if not cfg["environment"].get("id"):
        env = client.beta.environments.create(**environment_payload(cfg))
        cfg["environment"]["id"] = env.id
        save_config(cfg)
        print(f"Created self-hosted environment {env.id}")
    crew_cfg: dict[str, Any] = cfg.setdefault("crew", {})
    for member in members:
        create_or_update(client, crew_cfg.setdefault(member["name"], {}), crew_payload(member, cfg))
        save_config(cfg)
    crew_ids = [crew_cfg[m["name"]]["id"] for m in members]
    create_or_update(client, cfg["agent"], lead_payload(cfg, crew_ids))
    save_config(cfg)


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--config", type=Path, default=DEFAULT_CONFIG)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    load_dotenv(ROOT / ".env")
    config.use_config(args.config)
    cfg = load_crew_config()
    members = [parse_agent_md(p) for p in crew_files(Path(cfg["kit_abs"]["skill_folder"]))]
    if not 1 <= len(members) <= 19:
        raise SystemExit(f"A lead can roster 1-19 crew agents plus itself; found {len(members)}")
    if not cfg.get("skills"):
        print("Note: no skill uploaded yet (run register_skills.py --config ... first).")

    if args.dry_run:
        print("environment:", json.dumps(environment_payload(cfg)))
        for m in members:
            on = [c["name"] for c in toolset(m["tools"])[0]["configs"] if c["enabled"]]
            print(f"crew  {m['name']:<20} tools={on}  desc={len(m['description'])} chars")
        ids = [
            cfg.get("crew", {}).get(m["name"], {}).get("id") or f"<{m['name']}>" for m in members
        ]
        print("lead:", json.dumps(lead_payload(cfg, ids), indent=2))
        return

    provision(anthropic.Anthropic(), cfg, members)
    print('Next: start crew_worker.py on this machine, then crew_film.py start "<idea>".')


if __name__ == "__main__":
    main()
