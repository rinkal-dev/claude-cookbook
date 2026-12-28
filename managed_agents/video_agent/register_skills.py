"""Upload local skill folders (skills/<name>/SKILL.md) and record their skill_ids in agent_config.json.

    python register_skills.py                     # every folder under ./skills
    python register_skills.py skills/video-maker  # one folder
    python register_skills.py --dry-run           # show what would be uploaded

A folder already recorded in agent_config.json gets a new version instead of a new skill.
Extra entries you add by hand ({"type": "anthropic", "skill_id": "pptx"}, other custom ids) are kept.
"""

from __future__ import annotations

import argparse
import hashlib
from pathlib import Path
from typing import Any

import anthropic
from config import ROOT, load_config, save_config
from dotenv import load_dotenv

# Never uploaded: caches, installed dependencies and render scratch (setup.sh recreates them).
SKIP_NAMES = {".DS_Store", "__pycache__", "node_modules", "public", "out", ".venv"}


def collect_files(skill_dir: Path) -> list[tuple[str, bytes]]:
    """All files under skill_dir, named '<skill-dir-name>/<relative path>' as the Skills API expects."""
    if not (skill_dir / "SKILL.md").is_file():
        raise SystemExit(f"{skill_dir} has no SKILL.md at its root")
    files: list[tuple[str, bytes]] = []
    for path in sorted(skill_dir.rglob("*")):
        if path.is_file() and not SKIP_NAMES.intersection(path.parts) and path.suffix != ".pyc":
            files.append(
                (f"{skill_dir.name}/{path.relative_to(skill_dir).as_posix()}", path.read_bytes())
            )
    return files


def skill_hash(files: list[tuple[str, bytes]]) -> str:
    h = hashlib.sha256()
    for name, data in files:
        h.update(name.encode() + b"\0" + data)
    return h.hexdigest()[:16]


def local_skill_dirs() -> list[Path]:
    return sorted(d for d in (ROOT / "skills").iterdir() if (d / "SKILL.md").is_file())


def register_dirs(
    client: anthropic.Anthropic | None,
    cfg: dict[str, Any],
    skill_dirs: list[Path],
    only_changed: bool = False,
) -> bool:
    """Upload each skill folder (new skill, or new version if already recorded). Returns True if anything was uploaded.

    client=None means dry run. only_changed skips folders whose content hash matches the last upload.
    """
    skills: list[dict[str, str]] = cfg.setdefault("skills", [])
    uploaded = False
    for skill_dir in skill_dirs:
        source = (
            skill_dir.relative_to(ROOT).as_posix()
            if skill_dir.is_relative_to(ROOT)
            else str(skill_dir)
        )
        files = collect_files(skill_dir)
        digest = skill_hash(files)
        existing = next(
            (s for s in skills if s.get("type") == "custom" and s.get("source") == source), None
        )
        if only_changed and existing and existing.get("hash") == digest:
            continue

        if client is None:
            action = f"new version of {existing['skill_id']}" if existing else "new skill"
            print(f"[dry-run] {source}: {action} <- {', '.join(n for n, _ in files)}")
            continue

        if existing:
            version = client.skills.versions.create(existing["skill_id"], files=files)
            existing["hash"] = digest
            print(f"{source}: uploaded version {version.id} of {existing['skill_id']}")
        else:
            skill = client.skills.create(files=files)
            skills.append(
                {
                    "type": "custom",
                    "skill_id": skill.id,
                    "version": "latest",
                    "source": source,
                    "hash": digest,
                }
            )
            print(f"{source}: created {skill.id} ({skill.display_name})")
        uploaded = True
    return uploaded


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument(
        "dirs", nargs="*", type=Path, help="Skill folders (default: all under ./skills)"
    )
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    load_dotenv(ROOT / ".env")
    cfg = load_config()
    skill_dirs = [d.resolve() for d in args.dirs] or local_skill_dirs()
    client = None if args.dry_run else anthropic.Anthropic()
    register_dirs(client, cfg, skill_dirs)
    if client is not None:
        save_config(cfg)
        print(
            "Saved agent_config.json. Run `python setup_agent.py` to attach the skills to the agent."
        )


if __name__ == "__main__":
    main()
