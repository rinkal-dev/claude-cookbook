"""Run the crew's tools on this machine (the self-hosted sandbox). Keep it running while a film is made.

    python crew_worker.py
    python crew_worker.py --config other_config.json --max-concurrent-calls 4

Needs ANTHROPIC_ENVIRONMENT_KEY (generate it in the Console on the environment's page) in the shell
or in .env. The environment id comes from the config (setup_crew.py writes it). Stop with Ctrl-C:
the worker finishes its current call cleanly before it exits.
"""

from __future__ import annotations

import argparse
import asyncio
import contextlib
import os
import signal
from pathlib import Path

import config
from config import ROOT
from dotenv import load_dotenv
from setup_crew import DEFAULT_CONFIG, load_crew_config


def worker_settings(cfg: dict, env: dict[str, str]) -> tuple[str, str, Path]:
    """(environment id, environment key, workdir), or a clear error for what is missing."""
    key = env.get("ANTHROPIC_ENVIRONMENT_KEY")
    if not key:
        raise SystemExit(
            "Set ANTHROPIC_ENVIRONMENT_KEY (Console -> Managed Agents -> Environments -> "
            f"{cfg['environment']['name']} -> generate key)."
        )
    env_id = cfg["environment"].get("id") or env.get("ANTHROPIC_ENVIRONMENT_ID")
    if not env_id:
        raise SystemExit("No environment id yet: run `python setup_crew.py` first.")
    workdir = Path(cfg["kit_abs"]["workdir"])
    if not workdir.is_dir():
        raise SystemExit(f"workdir {workdir} does not exist")
    return env_id, key, workdir


async def serve(env_id: str, key: str, workdir: Path, max_calls: int) -> None:
    from anthropic import AsyncAnthropic
    from anthropic.lib.environments import EnvironmentWorker

    async with AsyncAnthropic(auth_token=key) as client:
        # File tools stay inside workdir (ricksclips/: the kit, character refs and projects);
        # attached skills are downloaded to workdir/skills/.
        worker = EnvironmentWorker(
            client,
            environment_id=env_id,
            environment_key=key,
            workdir=str(workdir),
            max_concurrent_calls=max_calls,
        )
        task = asyncio.create_task(worker.run())
        loop = asyncio.get_running_loop()
        for signum in (signal.SIGINT, signal.SIGTERM):
            loop.add_signal_handler(signum, task.cancel)
        print(f"Worker polling {env_id}; tools run in {workdir}. Ctrl-C to stop.")
        with contextlib.suppress(asyncio.CancelledError):
            await task


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--config", type=Path, default=DEFAULT_CONFIG)
    parser.add_argument(
        "--max-concurrent-calls",
        type=int,
        default=4,
        help="Tool calls of one session that may run at once (crew threads work in parallel)",
    )
    args = parser.parse_args()
    load_dotenv(ROOT / ".env")
    config.use_config(args.config)
    env_id, key, workdir = worker_settings(load_crew_config(), dict(os.environ))
    asyncio.run(serve(env_id, key, workdir, args.max_concurrent_calls))


if __name__ == "__main__":
    main()
