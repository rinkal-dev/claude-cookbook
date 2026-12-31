"""Upload local skill folders (skills/<name>/SKILL.md) and record their skill_ids in agent_config.json.

    python register_skills.py                     # every folder under ./skills
    python register_skills.py skills/video-maker  # one folder
    python register_skills.py --dry-run           # show what would be uploaded
    python register_skills.py --config ricks_config.json --skills-dir ../path/to/skills --dry-run

--skills-dir takes a skill folder (with SKILL.md) or a folder of skill folders, so skills can stay
outside this repo. --exclude PATTERN (repeatable, also `skill_exclude` in the config) leaves files
out of the upload, e.g. '*.png'. Folders over the Skills API limits are refused before uploading.

A folder already recorded in agent_config.json gets a new version instead of a new skill.
Extra entries you add by hand ({"type": "anthropic", "skill_id": "pptx"}, other custom ids) are kept.
"""

from __future__ import annotations

import argparse
import fnmatch
import hashlib
from pathlib import Path
from typing import Any

import anthropic
import config
from config import ROOT, load_config, save_config
from dotenv import load_dotenv

# Never uploaded: caches, installed dependencies and render scratch (setup.sh recreates them).
SKIP_NAMES = {".DS_Store", "__pycache__", "node_modules", "public", "out", ".venv"}

# Skills API limits (platform.claude.com/docs/en/build-with-claude/skills-guide).
MAX_UPLOAD_BYTES = 30_000_000  # "under 30 MB (uncompressed)"; decimal MB to stay on the safe side
MAX_NAME_CHARS = 64
MAX_DESCRIPTION_CHARS = 1024
SUMMARY_OVER = 20  # dry runs list every file up to this many, then only a summary


def is_excluded(rel_path: str, patterns: list[str]) -> bool:
    name = rel_path.rsplit("/", 1)[-1]
    return any(fnmatch.fnmatch(rel_path, p) or fnmatch.fnmatch(name, p) for p in patterns)


def collect_files(skill_dir: Path, exclude: list[str] | None = None) -> list[tuple[str, bytes]]:
    """All files under skill_dir, named '<skill-dir-name>/<relative path>' as the Skills API expects."""
    if not (skill_dir / "SKILL.md").is_file():
        raise SystemExit(f"{skill_dir} has no SKILL.md at its root")
    files: list[tuple[str, bytes]] = []
    for path in sorted(skill_dir.rglob("*")):
        rel = path.relative_to(skill_dir).as_posix()
        if (
            path.is_file()
            and not SKIP_NAMES.intersection(path.parts)
            and path.suffix != ".pyc"
            and not (rel != "SKILL.md" and is_excluded(rel, exclude or []))
        ):
            files.append((f"{skill_dir.name}/{rel}", path.read_bytes()))
    return files


def frontmatter(skill_md: str) -> dict[str, str]:
    """The simple `key: value` lines of SKILL.md's leading --- block (quotes stripped)."""
    lines = skill_md.splitlines()
    if not lines or lines[0].strip() != "---":
        return {}
    out: dict[str, str] = {}
    for line in lines[1:]:
        if line.strip() == "---":
            break
        key, sep, value = line.partition(":")
        if sep and not line.startswith((" ", "\t")):
            out[key.strip()] = value.strip().strip("\"'")
    return out


def limit_problems(files: list[tuple[str, bytes]]) -> list[str]:
    """What would make the Skills API reject this upload."""
    problems: list[str] = []
    total = sum(len(data) for _, data in files)
    if total >= MAX_UPLOAD_BYTES:
        problems.append(
            f"{total / 1e6:.1f} MB is over the {MAX_UPLOAD_BYTES / 1e6:.0f} MB upload limit "
            "(leave large media out with --exclude, e.g. '*.png')"
        )
    skill_md = next((d for n, d in files if n.count("/") == 1 and n.endswith("/SKILL.md")), b"")
    meta = frontmatter(skill_md.decode("utf-8", errors="replace"))
    name, description = meta.get("name", ""), meta.get("description", "")
    if not name:
        problems.append("SKILL.md has no `name:` in its frontmatter")
    elif len(name) > MAX_NAME_CHARS or not all(
        c.islower() or c.isdigit() or c == "-" for c in name
    ):
        problems.append(f"name {name!r} must be ≤{MAX_NAME_CHARS} lowercase letters, digits, '-'")
    elif "anthropic" in name or "claude" in name:
        problems.append(f"name {name!r} uses a reserved word")
    if not description:
        problems.append("SKILL.md has no `description:` in its frontmatter")
    elif len(description) > MAX_DESCRIPTION_CHARS:
        problems.append(f"description is {len(description)} chars (max {MAX_DESCRIPTION_CHARS})")
    return problems


def summary(files: list[tuple[str, bytes]]) -> str:
    if len(files) <= SUMMARY_OVER:
        return ", ".join(n for n, _ in files)
    total = sum(len(d) for _, d in files)
    largest = sorted(files, key=lambda f: len(f[1]), reverse=True)[:5]
    big = ", ".join(f"{n} ({len(d) / 1e6:.1f} MB)" for n, d in largest)
    return f"{len(files)} files, {total / 1e6:.1f} MB; largest: {big}"


def skill_dirs_in(folder: Path) -> list[Path]:
    """folder itself if it is a skill, else its direct sub-folders that are skills."""
    if not folder.is_dir():
        raise SystemExit(f"{folder} is not a folder")
    if (folder / "SKILL.md").is_file():
        return [folder]
    found = sorted(d for d in folder.iterdir() if (d / "SKILL.md").is_file())
    if not found:
        raise SystemExit(f"No SKILL.md in {folder} or its sub-folders")
    return found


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
    exclude: list[str] | None = None,
) -> bool:
    """Upload each skill folder (new skill, or new version if already recorded). Returns True if anything was uploaded.

    client=None means dry run. only_changed skips folders whose content hash matches the last upload.
    exclude adds to the config's `skill_exclude` patterns.
    """
    skills: list[dict[str, str]] = cfg.setdefault("skills", [])
    patterns = [*cfg.get("skill_exclude", []), *(exclude or [])]
    uploaded = False
    for skill_dir in skill_dirs:
        source = (
            skill_dir.relative_to(ROOT).as_posix()
            if skill_dir.is_relative_to(ROOT)
            else str(skill_dir)
        )
        files = collect_files(skill_dir, patterns)
        digest = skill_hash(files)
        existing = next(
            (s for s in skills if s.get("type") == "custom" and s.get("source") == source), None
        )
        if only_changed and existing and existing.get("hash") == digest:
            continue

        problems = limit_problems(files)
        if client is None:
            action = f"new version of {existing['skill_id']}" if existing else "new skill"
            print(f"[dry-run] {source}: {action} <- {summary(files)}")
            for problem in problems:
                print(f"[dry-run]   WOULD BE REJECTED: {problem}")
            continue
        if problems:
            raise SystemExit(f"{source} cannot be uploaded: " + "; ".join(problems))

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
    parser.add_argument(
        "--skills-dir",
        type=Path,
        action="append",
        default=[],
        help="A skill folder, or a folder of skill folders, anywhere on disk (repeatable)",
    )
    parser.add_argument(
        "--exclude", action="append", default=[], help="Glob of files to leave out (repeatable)"
    )
    parser.add_argument("--config", type=Path, help="Config file (default: agent_config.json)")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    load_dotenv(ROOT / ".env")
    if args.config:
        config.use_config(args.config)
    cfg = load_config()
    skill_dirs = [d.resolve() for d in args.dirs]
    for folder in args.skills_dir:
        skill_dirs += skill_dirs_in(folder.resolve())
    skill_dirs = skill_dirs or local_skill_dirs()
    client = None if args.dry_run else anthropic.Anthropic()
    register_dirs(client, cfg, skill_dirs, exclude=args.exclude)
    if client is not None:
        save_config(cfg)
        print(f"Saved {config.CONFIG_PATH.name}. Next: attach the skills to the agent.")


if __name__ == "__main__":
    main()
