"""Refresh the installed Antigravity plugin from the master SKILL.md and agents/.

Run after EVERY change to SKILL.md, CB_RULES.md, or agents/:
    python tools/refresh_installed_skill.py
Optional flags:
    --dry-run         Show what would be written without modifying any file.
    --target <dir>    Override plugin install directory (default: ~/.gemini/config/plugins/ricks-clips-v1-1).

Rebuilds rules/dept/ via tools/slice_rules.py and updates plugin.json,
skills/ricks-clips-v1-1/SKILL.md, and all agents/*.md using install.py's shared logic.
"""
import argparse
import os
import sys

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TOOLS_DIR)
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

import install as installer  # noqa: E402


def main():
    ap = argparse.ArgumentParser(description="Refresh the installed Ricks Clips Antigravity plugin.")
    ap.add_argument("--dry-run", action="store_true", help="Print actions without writing files.")
    ap.add_argument("--target", default=None, help="Override plugin install directory.")
    args = ap.parse_args()

    installer.run_slice_rules(ROOT, dry_run=args.dry_run)
    plugin_dir, count = installer.install_plugin(ROOT, plugin_dir=args.target, dry_run=args.dry_run)
    prefix = "[dry-run] " if args.dry_run else ""
    print("%srefreshed %s (%d agents)" % (prefix, plugin_dir, count))


if __name__ == "__main__":
    main()
