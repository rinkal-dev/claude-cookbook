"""Create (or update) the cloud environment and the Managed Agent described in agent_config.json.

    python setup_agent.py            # create missing resources, update the agent's skills/system/model
    python setup_agent.py --dry-run  # print the payloads only

Run once, and again whenever you change `skills`, `system` or `model` in agent_config.json.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from typing import Any

import anthropic
from config import ROOT, load_config, save_config, skills_for_api
from dotenv import load_dotenv

# Full agent toolset (bash, file ops, ...). Web tools are off: rendering needs no web access.
TOOLS: list[dict[str, Any]] = [
    {
        "type": "agent_toolset_20260401",
        "default_config": {"enabled": True, "permission_policy": {"type": "auto"}},
        "configs": [
            {"name": "web_fetch", "enabled": False},
            {"name": "web_search", "enabled": False},
        ],
    }
]


def config_hash(body: dict[str, Any]) -> str:
    return hashlib.sha256(json.dumps(body, sort_keys=True).encode()).hexdigest()[:16]


def environment_payload(env_cfg: dict[str, Any]) -> dict[str, Any]:
    return {
        "name": env_cfg["name"],
        "config": {
            "type": "cloud",
            "networking": env_cfg["networking"],
            "packages": env_cfg["packages"],
        },
    }


def agent_payload(cfg: dict[str, Any]) -> dict[str, Any]:
    a = cfg["agent"]
    return {
        "name": a["name"],
        "model": a["model"],
        "system": a["system"],
        "tools": TOOLS,
        "skills": skills_for_api(cfg),
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    load_dotenv(ROOT / ".env")
    cfg = load_config()
    env_body, agent_body = environment_payload(cfg["environment"]), agent_payload(cfg)

    if args.dry_run:
        print("environment:", json.dumps(env_body, indent=2))
        print("agent:", json.dumps(agent_body, indent=2))
        return

    provision(anthropic.Anthropic(), cfg)
    save_config(cfg)


def provision(client: anthropic.Anthropic, cfg: dict[str, Any]) -> None:
    """Create the environment if missing; create the agent, or update it to the config's skills/system/model."""
    env_body, agent_body = environment_payload(cfg["environment"]), agent_payload(cfg)
    env_hash = config_hash(env_body)
    env_cfg = cfg["environment"]
    if not env_cfg.get("id") or env_cfg.get("config_hash") != env_hash:
        # An environment's config only applies to new containers, so a changed config gets a new
        # environment. The old one is left as it is (archive it in the Console if you want).
        env = client.beta.environments.create(**env_body)
        if env_cfg.get("id"):
            print(f"Environment config changed: replaced {env_cfg['id']} with {env.id}")
        else:
            print(f"Created environment {env.id}")
        env_cfg["id"], env_cfg["config_hash"] = env.id, env_hash

    agent_cfg = cfg["agent"]
    if not agent_cfg.get("id"):
        agent = client.beta.agents.create(**agent_body)
        print(f"Created agent {agent.id} v{agent.version}")
    else:
        agent = client.beta.agents.update(
            agent_cfg["id"], version=agent_cfg["version"], **agent_body
        )
        print(f"Updated agent {agent.id} -> v{agent.version}")
    agent_cfg["id"], agent_cfg["version"] = agent.id, agent.version
    print(f"Skills attached: {[s['skill_id'] for s in agent_body['skills']] or 'none'}")


if __name__ == "__main__":
    main()
