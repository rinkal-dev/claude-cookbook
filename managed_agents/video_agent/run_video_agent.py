"""Make a video from a prompt. First run (or after you edit a skill) uploads skills and sets up the agent itself.

./make-video "A 20-second teaser for a coffee subscription app"
./make-video "..." --budget-usd 5
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path
from typing import Any, Literal

import anthropic
from config import ROOT, load_config, save_config
from dotenv import load_dotenv
from register_skills import local_skill_dirs, register_dirs
from setup_agent import config_hash, environment_payload, provision

RECONNECT_DELAY_S = 2
NO_CREDENTIALS = (
    "Add ANTHROPIC_API_KEY=sk-ant-... to video-agent/.env (create a key at platform.claude.com), "
    "or run `ant auth login`."
)


def short(value: Any, limit: int = 160) -> str:
    text = value if isinstance(value, str) else json.dumps(value)
    text = " ".join(text.split())
    return text if len(text) <= limit else text[: limit - 1] + "…"


def confirm(event: Any) -> Literal["allow", "deny"]:
    """Answer a tool call the server paused for approval. Unattended runs deny."""
    if not sys.stdin.isatty():
        return "deny"
    answer = input(f"\nAllow {event.name} {short(event.input)}? [y/N] ").strip().lower()
    return "allow" if answer in ("y", "yes") else "deny"


def handle(client: anthropic.Anthropic, session_id: str, event: Any) -> str | None:
    """Log one event. Returns the stop reason when the turn is over, else None."""
    match event.type:
        case "agent.message":
            for block in event.content:
                if block.type == "text":
                    print(block.text, end="", flush=True)
            print()
        case "agent.tool_use":
            arg = event.input.get("command") or event.input.get("path") or event.input
            print(f"  [tool_use] {event.name}: {short(arg)}")
            if event.evaluated_permission == "ask":
                result = confirm(event)
                client.beta.sessions.events.send(
                    session_id,
                    events=[
                        {
                            "type": "user.tool_confirmation",
                            "tool_use_id": event.id,
                            "result": result,
                        }
                    ],
                )
        case "session.error":
            print(f"  [session.error] {short(event.to_dict())}", file=sys.stderr)
        case "session.status_idle":
            reason = event.stop_reason.type
            if reason == "requires_action":  # waiting on a confirmation we send above
                return None
            if event.stop_details is not None:
                print(f"  [stopped] {short(event.stop_details.to_dict())}", file=sys.stderr)
            return reason
        case "session.status_terminated":
            return "terminated"
    return None


def turn_already_over(client: anthropic.Anthropic, session_id: str) -> str | None:
    """After a reconnect: did the turn end while we were disconnected?"""
    if client.beta.sessions.retrieve(session_id).status == "terminated":
        return "terminated"
    idles = client.beta.sessions.events.list(
        session_id, types=["session.status_idle"], order="desc", limit=1
    )
    for event in idles.data:
        if event.type == "session.status_idle" and event.stop_reason.type != "requires_action":
            return event.stop_reason.type
    return None


def run_turn(client: anthropic.Anthropic, session_id: str, prompt: str) -> str:
    sent = False
    while True:
        try:
            # Open the stream BEFORE sending, so no event is missed.
            with client.beta.sessions.events.stream(session_id) as stream:
                if not sent:
                    client.beta.sessions.events.send(
                        session_id,
                        events=[
                            {"type": "user.message", "content": [{"type": "text", "text": prompt}]}
                        ],
                    )
                    sent = True
                elif reason := turn_already_over(client, session_id):
                    return reason
                for event in stream:
                    if reason := handle(client, session_id, event):
                        return reason
            print("  [stream ended early, reconnecting]", file=sys.stderr)
        except anthropic.APIConnectionError as err:
            print(f"  [connection error, reconnecting] {err}", file=sys.stderr)
        except anthropic.APIStatusError as err:
            if 400 <= err.status_code < 500 and err.status_code not in (408, 409, 429):
                raise
            print(f"  [API {err.status_code}, reconnecting]", file=sys.stderr)
        time.sleep(RECONNECT_DELAY_S)


def download_outputs(client: anthropic.Anthropic, session_id: str, out_dir: Path) -> list[Path]:
    """Download files the agent wrote to /mnt/session/outputs/ (indexing lags idle by ~1-3 s)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    for _ in range(6):
        listing = client.beta.files.list(scope_id=session_id, betas=["managed-agents-2026-04-01"])
        files = [f for f in listing if f.downloadable]  # the list also holds mounted inputs
        if files:
            break
        time.sleep(2)
    saved: list[Path] = []
    for f in files:
        target = out_dir / Path(f.filename).name  # never trust a remote path
        client.beta.files.download(f.id).write_to_file(target)
        saved.append(target)
    return saved


def ensure_ready(client: anthropic.Anthropic, cfg: dict[str, Any]) -> None:
    """Upload new/changed skills and create or update the environment and agent, only when needed."""
    changed = register_dirs(client, cfg, local_skill_dirs(), only_changed=True)
    env_changed = cfg["environment"].get("config_hash") != config_hash(
        environment_payload(cfg["environment"])
    )
    if changed or env_changed or not cfg["agent"].get("id") or not cfg["environment"].get("id"):
        print("Setting up the agent (first run, or a skill or the environment changed)...")
        provision(client, cfg)
    save_config(cfg)


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("prompt", nargs="?", help="What video to make (asked for if omitted)")
    parser.add_argument("--output-dir", type=Path, default=ROOT / "output")
    parser.add_argument(
        "--budget-usd", type=int, help="Hard cap on the session's list-priced spend, in whole USD"
    )
    args = parser.parse_args()
    prompt = (args.prompt or input("What video should I make? ")).strip()
    if not prompt:
        sys.exit("No prompt given.")

    load_dotenv(ROOT / ".env")
    has_profile = (
        Path.home() / ".config" / "anthropic"
    ).is_dir()  # `ant auth login` stores its profile here
    if not (
        os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("ANTHROPIC_AUTH_TOKEN") or has_profile
    ):
        sys.exit(NO_CREDENTIALS)
    client = anthropic.Anthropic()

    cfg = load_config()
    try:
        ensure_ready(client, cfg)
    except anthropic.AuthenticationError:
        sys.exit("Your Anthropic credentials were rejected. " + NO_CREDENTIALS)
    agent, env_id = cfg["agent"], cfg["environment"]["id"]
    extra: dict[str, Any] = {}
    if args.budget_usd:
        extra["budget"] = {
            "type": "limit",
            "max_list_cost": {"amount": str(args.budget_usd * 100), "currency": "USD"},
        }

    session = client.beta.sessions.create(
        agent={"type": "agent", "id": agent["id"], "version": agent["version"]},
        environment_id=env_id,
        async_tools={"type": "enabled"},
        title=f"Video: {short(prompt, 60)}",
        **extra,
    )
    print(f"Session {session.id}")
    print(f"Trace: https://platform.claude.com/workspaces/default/agents/sessions/{session.id}\n")

    reason = run_turn(client, session.id, prompt)
    print(f"\nTurn ended: {reason}")

    saved = download_outputs(client, session.id, args.output_dir / session.id)
    for path in saved:
        print(f"Downloaded {path}")
    if not any(p.suffix.lower() == ".mp4" for p in saved):
        sys.exit("No .mp4 found in the session outputs.")


if __name__ == "__main__":
    main()
