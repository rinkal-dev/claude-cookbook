"""Make a film with the crew, gate by gate.

    python crew_film.py start "the 1904 Olympic marathon" --budget-usd 150
    python crew_film.py reply "OK"                   # or your notes; continues the last film
    python crew_film.py reply "make scene 3 brighter" --session sesn_...
    python crew_film.py status

Each command streams the lead's work until it stops: at a gate (it tells you what to review and
where the files are), when it is done, or when the budget runs out. crew_worker.py must be
running on this machine, because every tool call runs here. Files land in the projects folder.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path
from typing import Any

import anthropic
import config
from config import ROOT, save_config
from dotenv import load_dotenv
from run_video_agent import run_turn, short
from setup_crew import DEFAULT_CONFIG, load_crew_config


def budget(usd: int | None, cfg: dict[str, Any]) -> dict[str, Any]:
    """A session budget is required: crew threads and workflow runs all spend tokens."""
    amount = usd or cfg.get("session_budget_usd")
    if not amount or amount <= 0:
        raise SystemExit(
            "Set a spending cap: --budget-usd N (or session_budget_usd in the config). "
            "The session stops when it is reached."
        )
    return {"type": "limit", "max_list_cost": {"amount": str(int(amount) * 100), "currency": "USD"}}


def start(client: anthropic.Anthropic, cfg: dict[str, Any], idea: str, usd: int | None) -> str:
    lead, env_id = cfg["agent"], cfg["environment"].get("id")
    if not lead.get("id") or not env_id:
        raise SystemExit("Run `python setup_crew.py` first (no lead agent or environment yet).")
    session = client.beta.sessions.create(
        agent={"type": "agent", "id": lead["id"], "version": lead["version"]},
        environment_id=env_id,
        async_tools={"type": "enabled"},
        budget=budget(usd, cfg),
        title=f"Ricks Clips: {short(idea, 60)}",
    )
    cfg["last_session"] = session.id
    save_config(cfg)
    print(f"Session {session.id}")
    print(f"Trace: https://platform.claude.com/workspaces/default/agents/sessions/{session.id}\n")
    return session.id


def after_turn(reason: str, session_id: str) -> None:
    print(f"\nStopped: {reason}")
    if reason == "end_turn":
        print(f'Review, then: python crew_film.py reply "OK" (or your notes)  [{session_id}]')


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--config", type=Path, default=DEFAULT_CONFIG)
    sub = parser.add_subparsers(dest="command", required=True)
    p_start = sub.add_parser("start", help="Start a new film")
    p_start.add_argument("idea")
    p_start.add_argument("--budget-usd", type=int)
    p_reply = sub.add_parser("reply", help="Answer a gate: OK or notes")
    p_reply.add_argument("message")
    p_reply.add_argument("--session")
    p_status = sub.add_parser("status", help="Show the session's state")
    p_status.add_argument("--session")
    args = parser.parse_args()

    load_dotenv(ROOT / ".env")
    config.use_config(args.config)
    cfg = load_crew_config()
    client = anthropic.Anthropic()

    if args.command == "start":
        session_id = start(client, cfg, args.idea, args.budget_usd)
        kickoff = f"Read START_HERE.md, then make a new Ricks Clips style short: {args.idea}"
        after_turn(run_turn(client, session_id, kickoff), session_id)
        return

    session_id = args.session or cfg.get("last_session")
    if not session_id:
        sys.exit('No film yet: run `python crew_film.py start "<idea>"`.')
    if args.command == "status":
        s = client.beta.sessions.retrieve(session_id)
        print(f"{session_id}: {s.status}")
        usage = getattr(s, "usage", None)
        if usage is not None:
            print(short(usage.to_dict(), 400))
        return
    after_turn(run_turn(client, session_id, args.message), session_id)


if __name__ == "__main__":
    main()
