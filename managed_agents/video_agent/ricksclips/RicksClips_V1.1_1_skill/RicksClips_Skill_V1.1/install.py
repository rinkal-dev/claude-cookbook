"""Ricks Clips Animation Skill V1.1 installer for Antigravity.

Run once from the skill folder:
    python install.py
Optional flags:
    --dry-run            Show what would be written without modifying any file.
    --skip-path-replace  Install/refresh the Antigravity plugin without rewriting <SKILL_ROOT> in place.
    --target <dir>       Override plugin install directory (default: ~/.gemini/config/plugins/ricks-clips-v1-1).

It does four things:
 1. Replaces <SKILL_ROOT> in every text file with the real path of this folder (so briefs work).
 2. Runs tools/slice_rules.py so rules/dept/*.md slices match CB_RULES.md.
 3. Writes the Antigravity plugin bundle at ~/.gemini/config/plugins/ricks-clips-v1-1/:
      - plugin.json
      - skills/ricks-clips-v1-1/SKILL.md (absolute paths)
      - agents/*.md (all 16 subagents converted to Antigravity frontmatter + native tool names)
 4. Is safe to run again, including after moving the folder.
"""
import argparse
import glob
import json
import os
import re
import subprocess
import sys

PLUGIN_NAME = "ricks-clips-v1-1"
ROOT = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
HOME = os.path.expanduser("~")
MARK = os.path.join(ROOT, ".install_root")
TEXT = (".md", ".txt", ".py", ".mjs", ".js", ".json", ".sh", ".html", ".csv", ".css", ".tsx", ".ts")
PLACE = "<SKILL_ROOT>"

FRONT_RE = re.compile(r"\A---\r?\n(.*?)\r?\n---\r?\n", re.S)
REL_DIRS_INSTALL = r"(?<![\w/\.:-])(templates|tools|references|library|examples|agents|rules)/"
REL_DIRS_REFRESH = r"(?<![\w/\\.:-])(templates|tools|references|library|examples|episodes|rick-shorts|agents|rules)/"
DOC_LINKS = r"\]\((WORKFLOW|DENSITY_RULES|HANDOFF|FILE_GUIDE|CINEMATOGRAPHY|CB_RULES|START_HERE|README)\.md\)"

# Claude Code tool name -> Antigravity native tool name(s)
CLAUDE_TO_AGY_TOOLS = {
    "read": ["read_file"],
    "glob": ["read_file"],
    "grep": ["read_file"],
    "edit": ["edit_file"],
    "multiedit": ["edit_file"],
    "write": ["write_file"],
    "bash": ["run_command", "manage_task"],
    "websearch": ["search_web"],
    "webfetch": ["search_web"],
    # Already-native Antigravity names pass through cleanly
    "read_file": ["read_file"],
    "edit_file": ["edit_file"],
    "write_file": ["write_file"],
    "run_command": ["run_command"],
    "manage_task": ["manage_task"],
    "search_web": ["search_web"],
}

DEFAULT_AGY_TOOLS = ["read_file", "edit_file", "write_file", "run_command", "manage_task", "search_web"]


def default_plugin_dir():
    return os.path.join(HOME, ".gemini", "config", "plugins", PLUGIN_NAME)


def absolutize(text, root, include_episode_dirs=False):
    pat = REL_DIRS_REFRESH if include_episode_dirs else REL_DIRS_INSTALL
    return re.sub(pat, root + r"/\1/", text)


def map_tools(raw_value):
    s = raw_value.strip()
    if s.startswith("[") and s.endswith("]"):
        s = s[1:-1]
    mapped = []
    for item in re.split(r"[,\s]+", s):
        tok = item.strip().strip("'\"")
        if not tok:
            continue
        for native in CLAUDE_TO_AGY_TOOLS.get(tok.lower(), []):
            if native not in mapped:
                mapped.append(native)
    return mapped or list(DEFAULT_AGY_TOOLS)


def convert_agent_frontmatter(raw_front, fallback_name):
    """Convert Claude Code or Antigravity agent YAML frontmatter to Antigravity schema."""
    lines = raw_front.replace("\r\n", "\n").splitlines()
    data = {}
    for line in lines:
        m = re.match(r"^([A-Za-z0-9_-]+):\s*(.*)$", line)
        if not m:
            continue
        key, val = m.group(1), m.group(2).strip()
        if key in ("model", "color"):
            continue
        data[key] = val

    name = data.get("name") or fallback_name
    desc = data.get("description") or f"Ricks Clips studio department subagent: {name}."
    tools = map_tools(data["tools"]) if "tools" in data else list(DEFAULT_AGY_TOOLS)

    out = [
        f"name: {name}",
        f"description: {desc}",
        "subagent: true",
        "mainAgent: false",
        f"tools: [{', '.join(tools)}]",
    ]
    # Preserve any non-standard custom fields other than the ones rewritten above
    for k, v in data.items():
        if k not in ("name", "description", "subagent", "mainAgent", "tools"):
            out.append(f"{k}: {v}")
    return "---\n" + "\n".join(out) + "\n---\n"


def replace_skill_root(root=ROOT, dry_run=False):
    mark = os.path.join(root, ".install_root")
    old = open(mark, encoding="utf-8").read().strip() if os.path.exists(mark) else None
    targets = [PLACE] + ([old] if old and old != root else [])
    changed = repl = 0
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if d not in ("node_modules", ".git")]
        for f in fn:
            if not f.lower().endswith(TEXT) or f == "install.py":
                continue
            p = os.path.join(dp, f)
            try:
                s = open(p, "rb").read().decode("utf-8")
            except Exception:
                continue
            o = s
            for t in targets:
                s = s.replace(t, root)
            if s != o:
                changed += 1
                repl += sum(o.count(t) for t in targets)
                if not dry_run:
                    open(p, "wb").write(s.encode("utf-8"))
    if not dry_run:
        open(mark, "w", encoding="utf-8").write(root)
    prefix = "[dry-run] " if dry_run else ""
    print("%spaths: %d replacements in %d files -> %s" % (prefix, repl, changed, root))


def run_slice_rules(root=ROOT, dry_run=False):
    slicer = os.path.join(root, "tools", "slice_rules.py")
    if not os.path.exists(slicer):
        return
    if dry_run:
        print("[dry-run] slices -> would run %s" % slicer)
        return
    subprocess.run([sys.executable, slicer], check=True, stdout=subprocess.DEVNULL)
    print("slices -> rebuilt rules/dept/")


def build_plugin_manifest():
    return {
        "name": PLUGIN_NAME,
        "displayName": "Ricks Clips Animation Skill V1.1",
        "version": "1.1.0",
        "description": (
            "Ricks Clips Animation Skill V1.1 for Antigravity: makes Ricks Clips style 3D cartoon "
            "true-story Shorts with the lean pipeline, kit3d look, ElevenLabs audio, and 16 studio crew subagents."
        ),
        "suggestedPrompts": [
            "Read START_HERE.md, then make me a new Ricks Clips style short. Pitch me three true stories first.",
            "Check film.json with tools/film_plan.py and summarize any gates that need fixing.",
            "Review the current episode's PICTURE_PLAN.md and LOOK_BIBLE.md against CB_RULES.md.",
        ],
    }


def install_plugin(root=ROOT, plugin_dir=None, dry_run=False, include_episode_dirs=True):
    root = os.path.abspath(root).replace("\\", "/")
    plugin_dir = plugin_dir or default_plugin_dir()
    prefix = "[dry-run] " if dry_run else ""

    # 1. plugin.json
    manifest_path = os.path.join(plugin_dir, "plugin.json")
    manifest = build_plugin_manifest()
    if not dry_run:
        os.makedirs(plugin_dir, exist_ok=True)
        with open(manifest_path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(manifest, f, indent=2)
            f.write("\n")
    print("%splugin -> %s" % (prefix, manifest_path))

    # 2. skill (skills/ricks-clips-v1-1/SKILL.md)
    master_path = os.path.join(root, "SKILL.md")
    master = open(master_path, encoding="utf-8").read().replace("\r\n", "\n")
    m = FRONT_RE.match(master)
    if not m:
        sys.exit("Master SKILL.md is missing YAML frontmatter: " + master_path)
    front, body = m.group(0), master[m.end():]
    # Keep skill name aligned with the folder name so Antigravity loads it
    front = re.sub(r"(?m)^name:\s*.*$", f"name: {PLUGIN_NAME}", front)
    body = absolutize(body, root, include_episode_dirs=include_episode_dirs)
    body = re.sub(
        DOC_LINKS,
        lambda k: "](%s/%s.md)" % (root.replace(" ", "%20"), k.group(1)),
        body,
    )
    note = (
        "\n> **Installed Antigravity plugin copy.** Master: `%s/SKILL.md`. "
        "Run `python \"%s/tools/refresh_installed_skill.py\"` after changing the master or `agents/`.\n"
        % (root, root)
    )
    skill_dst_dir = os.path.join(plugin_dir, "skills", PLUGIN_NAME)
    skill_dst = os.path.join(skill_dst_dir, "SKILL.md")
    if not dry_run:
        os.makedirs(skill_dst_dir, exist_ok=True)
        with open(skill_dst, "w", encoding="utf-8", newline="\n") as f:
            f.write(front + note + body)
    print("%sskill  -> %s (%d chars)" % (prefix, skill_dst, len(body)))

    # 3. agents (agents/*.md -> plugin/agents/*.md with Antigravity frontmatter)
    agents_dst = os.path.join(plugin_dir, "agents")
    if not dry_run:
        os.makedirs(agents_dst, exist_ok=True)
    agent_files = sorted(glob.glob(os.path.join(root, "agents", "*.md")))
    for p in agent_files:
        raw = open(p, encoding="utf-8").read().replace("\r\n", "\n")
        mm = FRONT_RE.match(raw)
        fallback = os.path.splitext(os.path.basename(p))[0]
        if mm:
            head = convert_agent_frontmatter(mm.group(1), fallback)
            abody = raw[mm.end():]
        else:
            head = convert_agent_frontmatter("", fallback)
            abody = raw
        abody = absolutize(abody, root, include_episode_dirs=False)
        for n in ("CINEMATOGRAPHY.md", "SKILL.md", "CB_RULES.md"):
            abody = abody.replace("`%s`" % n, "`%s/%s`" % (root, n))
        out_path = os.path.join(agents_dst, os.path.basename(p))
        if not dry_run:
            with open(out_path, "w", encoding="utf-8", newline="\n") as f:
                f.write(head + abody)
        print("%sagent  -> %s" % (prefix, os.path.basename(p)))
    return plugin_dir, len(agent_files)


def main():
    ap = argparse.ArgumentParser(description="Install Ricks Clips Animation Skill V1.1 as an Antigravity plugin.")
    ap.add_argument("--dry-run", action="store_true", help="Print actions without writing files.")
    ap.add_argument("--skip-path-replace", action="store_true", help="Do not rewrite <SKILL_ROOT> placeholders.")
    ap.add_argument("--target", default=None, help="Override plugin install directory.")
    args = ap.parse_args()

    if not args.skip_path_replace:
        replace_skill_root(ROOT, dry_run=args.dry_run)
    run_slice_rules(ROOT, dry_run=args.dry_run)
    plugin_dir, count = install_plugin(ROOT, plugin_dir=args.target, dry_run=args.dry_run)
    print(
        "%sDone (%d agents installed to %s). Open Antigravity in this folder "
        "(manage plugin at customization://%s) and paste the first prompt from INSTALL.md."
        % ("[dry-run] " if args.dry_run else "", count, plugin_dir, PLUGIN_NAME)
    )


if __name__ == "__main__":
    main()
