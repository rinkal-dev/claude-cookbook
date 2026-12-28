"""Shared helpers for reading/writing agent_config.json."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
CONFIG_PATH = ROOT / "agent_config.json"

# Keys the Managed Agents API accepts on a skill reference; anything else (e.g. "source") is local metadata.
SKILL_API_KEYS = ("type", "skill_id", "version")


def load_config() -> dict[str, Any]:
    return json.loads(CONFIG_PATH.read_text())


def save_config(cfg: dict[str, Any]) -> None:
    CONFIG_PATH.write_text(json.dumps(cfg, indent=2) + "\n")


def skills_for_api(cfg: dict[str, Any]) -> list[dict[str, str]]:
    """Validate the `skills` list and strip local-only keys before sending it to the API."""
    out: list[dict[str, str]] = []
    for entry in cfg.get("skills", []):
        if entry.get("type") not in ("custom", "anthropic") or not entry.get("skill_id"):
            raise ValueError(f"Invalid skill entry in agent_config.json: {entry!r}")
        out.append({k: entry[k] for k in SKILL_API_KEYS if entry.get(k)})
    return out
