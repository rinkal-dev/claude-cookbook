"""Tokens and working time of a film, per helper (CB_RULES section 11, T9).

Reads Antigravity conversation transcripts from ~/.gemini/antigravity/brain/<conversation-id>/
(or legacy Claude Code JSONL logs when --claude-dir is passed). Nothing is sent anywhere.

Usage:
    python tools/token_report.py                                # newest Antigravity conversation
    python tools/token_report.py <conversation-id>              # a named conversation
    python tools/token_report.py <id> --until 2026-11-14T19:26+07:00
    python tools/token_report.py --brain-dir <path>             # override Antigravity brain root
    python tools/token_report.py --claude-dir <path> [id]       # read legacy Claude Code JSONL logs

Prints: steps, subagent invocations, wall time, working time (gaps ending with a user message excluded),
and token totals if usage counters are present in the transcript. Writes token_report.json beside the log.
Faults to explain at delivery: a helper over 60 million tokens; a film over 450 million.
"""
import argparse
import collections
import datetime as dt
import glob
import json
import os
import sys

HOME = os.path.expanduser("~")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLAUDE_KEYS = ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")


def iso(t):
    if isinstance(t, (int, float)):
        return dt.datetime.fromtimestamp(t / 1000.0 if t > 1e12 else t, tz=dt.timezone.utc)
    return dt.datetime.fromisoformat(str(t).replace("Z", "+00:00"))


def parse_timestamp(d):
    for key in ("timestamp", "createdAt", "created_at", "time"):
        val = d.get(key)
        if val:
            try:
                return iso(val)
            except Exception:
                pass
    return None


def extract_usage(d):
    """Return normalized usage dict if present in either Antigravity or Claude JSONL shapes."""
    m = d.get("message") if isinstance(d.get("message"), dict) else {}
    u = m.get("usage") or d.get("usage") or d.get("usageMetadata") or d.get("tokenUsage")
    if not isinstance(u, dict):
        return None
    if any(k in u for k in CLAUDE_KEYS):
        return {k: int(u.get(k) or 0) for k in CLAUDE_KEYS}
    prompt = int(u.get("promptTokenCount") or u.get("inputTokens") or 0)
    cached = int(u.get("cachedContentTokenCount") or u.get("cacheReadInputTokens") or 0)
    out = int(u.get("candidatesTokenCount") or u.get("outputTokens") or 0)
    total = int(u.get("totalTokenCount") or 0)
    if prompt or cached or out or total:
        return {
            "input_tokens": max(prompt - cached, 0),
            "cache_creation_input_tokens": 0,
            "cache_read_input_tokens": cached,
            "output_tokens": out or max(total - prompt, 0),
        }
    return None


def is_human_message(d):
    role = (d.get("role") or d.get("type") or "").lower()
    if role != "user" or d.get("isMeta"):
        return False
    c = (d.get("message") or {}).get("content") if isinstance(d.get("message"), dict) else d.get("content")
    if isinstance(c, list):
        if any(isinstance(x, dict) and x.get("type") == "tool_result" for x in c):
            return False
        c = " ".join(x.get("text", "") for x in c if isinstance(x, dict))
    s = (c or "").strip() if isinstance(c, str) else ""
    return (
        bool(s)
        and not s.startswith(("<", "[SYSTEM"))
        and "task-notification" not in s[:200]
        and "hand-back" not in s[:300]
    )


def extract_subagent_calls(d):
    """Count invoke_subagent calls recorded in a transcript line."""
    hits = []
    raw = json.dumps(d)
    if "invoke_subagent" not in raw:
        return hits
    calls = d.get("tool_calls") or d.get("toolCalls") or []
    if isinstance(calls, list):
        for tc in calls:
            if not isinstance(tc, dict):
                continue
            name = tc.get("name") or (tc.get("function") or {}).get("name")
            if name == "invoke_subagent":
                args = tc.get("args") or tc.get("arguments") or {}
                if isinstance(args, str):
                    try:
                        args = json.loads(args)
                    except Exception:
                        args = {}
                hits.append(args.get("Role") or args.get("TypeName") or "subagent")
    if not hits:
        msg = d.get("message")
        content = msg.get("content") if isinstance(msg, dict) else d.get("content")
        if isinstance(content, list):
            for part in content:
                if isinstance(part, dict) and part.get("name") == "invoke_subagent":
                    inp = part.get("input") or {}
                    hits.append(inp.get("Role") or inp.get("TypeName") or "subagent")
    return hits


def scan_jsonl(path, until=None):
    seen = {}
    ts = []
    hum = []
    subagents = []
    steps = 0
    for line in open(path, encoding="utf-8-sig", errors="replace"):
        line = line.strip()
        if not line:
            continue
        try:
            d = json.loads(line)
        except Exception:
            continue
        if not isinstance(d, dict):
            continue
        t = parse_timestamp(d)
        if until and t and t > until:
            continue
        if t:
            ts.append(t)
        steps += 1
        if is_human_message(d):
            hum.append(t)
        subagents.extend(extract_subagent_calls(d))
        usage = extract_usage(d)
        if usage:
            m = d.get("message") if isinstance(d.get("message"), dict) else {}
            key = m.get("id") or d.get("uuid") or d.get("id") or f"line-{steps}"
            seen[key] = usage
    tot = collections.Counter()
    for u in seen.values():
        for k in CLAUDE_KEYS:
            tot[k] += u.get(k) or 0
    return tot, sorted(ts), sorted(x for x in hum if x), len(seen) or steps, subagents


def find_agy_transcript(brain_dir, sid=None):
    if sid:
        candidate = os.path.join(brain_dir, sid, ".system_generated", "logs", "transcript.jsonl")
        if os.path.isfile(candidate):
            return sid, candidate
        sys.exit("no Antigravity transcript found: " + candidate)
    pattern = os.path.join(brain_dir, "*", ".system_generated", "logs", "transcript.jsonl")
    found = glob.glob(pattern)
    if not found:
        sys.exit("no Antigravity transcripts found under: " + brain_dir)
    newest = max(found, key=os.path.getmtime)
    conv_id = os.path.basename(os.path.dirname(os.path.dirname(os.path.dirname(newest))))
    return conv_id, newest


def find_claude_session(claude_dir, sid=None):
    if not os.path.isdir(claude_dir):
        sys.exit("no session folder: " + claude_dir)
    if sid:
        path = os.path.join(claude_dir, sid + ".jsonl")
        if not os.path.isfile(path):
            sys.exit("no Claude session file: " + path)
        return sid, path
    found = glob.glob(os.path.join(claude_dir, "*.jsonl"))
    if not found:
        sys.exit("no Claude session files under: " + claude_dir)
    newest = max(found, key=os.path.getmtime)
    return os.path.basename(newest)[:-6], newest


def calc_work_hours(spans):
    spans.sort()
    merged = []
    for a, b in spans:
        if merged and a <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], b))
        else:
            merged.append((a, b))
    return sum((b - a).total_seconds() for a, b in merged) / 3600.0


def main():
    ap = argparse.ArgumentParser(description="Report Antigravity (or legacy Claude Code) session time and token usage.")
    ap.add_argument("session_id", nargs="?", help="Conversation/session ID (default: newest).")
    ap.add_argument("--until", default=None, help="ISO timestamp cutoff.")
    ap.add_argument(
        "--brain-dir",
        default=os.environ.get("ANTIGRAVITY_BRAIN_DIR") or os.path.join(HOME, ".gemini", "antigravity", "brain"),
        help="Antigravity brain directory.",
    )
    ap.add_argument("--claude-dir", default=None, help="Read legacy Claude Code JSONL logs from this directory.")
    ap.add_argument("--out", default=None, help="Write JSON report to this path.")
    args = ap.parse_args()

    until = dt.datetime.fromisoformat(args.until) if args.until else None
    mode = "claude" if args.claude_dir else "antigravity"

    if mode == "claude":
        sid, main_log = find_claude_session(args.claude_dir, args.session_id)
        sub_logs = glob.glob(os.path.join(args.claude_dir, sid, "subagents", "*.jsonl"))
        default_out = os.path.join(args.claude_dir, sid + ".token_report.json")
    else:
        sid, main_log = find_agy_transcript(args.brain_dir, args.session_id)
        sub_logs = []
        default_out = os.path.join(os.path.dirname(main_log), "token_report.json")

    main_tot, main_ts, main_hum, main_steps, sub_calls = scan_jsonl(main_log, until)
    allt = collections.Counter(main_tot)
    spans = []
    human_set = set(main_hum)
    for a, b in zip(main_ts, main_ts[1:]):
        if b not in human_set:
            spans.append((a, b))

    rows = []
    for f in sub_logs:
        tot, ts, _, n, _ = scan_jsonl(f, until)
        if not ts:
            continue
        meta = f[:-6] + ".meta.json"
        desc = ""
        try:
            desc = json.load(open(meta, encoding="utf-8")).get("description", "")
        except Exception:
            pass
        a = b = ts[0]
        act = 0.0
        for x in ts[1:]:
            if (x - b).total_seconds() < 2700:
                b = x
            else:
                spans.append((a, b))
                act += (b - a).total_seconds()
                a = b = x
        spans.append((a, b))
        act += (b - a).total_seconds()
        rows.append({
            "helper": desc or os.path.basename(f)[:24],
            "tokens": sum(tot.values()),
            "reread": tot["cache_read_input_tokens"],
            "written": tot["output_tokens"],
            "steps": n,
            "hours": round(act / 3600.0, 2),
        })
        allt.update(tot)

    work = calc_work_hours(spans)
    wall = (main_ts[-1] - main_ts[0]).total_seconds() / 3600.0 if len(main_ts) >= 2 else 0.0
    rows.sort(key=lambda r: -r["tokens"])
    grand = sum(allt.values())

    print(f"mode {mode} | session {sid}")
    print(f"log  {main_log}")
    if grand > 0:
        print(
            f"TOTAL {grand / 1e6:,.1f} M tokens | "
            f"re-reading {100 * allt['cache_read_input_tokens'] / max(grand, 1):.1f} % | "
            f"new reading {allt['cache_creation_input_tokens'] / 1e6:,.1f} M | "
            f"written {allt['output_tokens'] / 1e6:,.1f} M"
        )
    else:
        print("TOTAL tokens: not recorded in transcript JSONL (reporting steps, time, and subagent invocations)")
    print(
        f"lead session {sum(main_tot.values()) / 1e6:,.1f} M in {main_steps} steps | "
        f"subagents invoked {len(sub_calls)} | wall {wall:.1f} h | working {work:.1f} h | "
        f"helper-hours {sum(r['hours'] for r in rows):.1f}"
    )
    if rows:
        print(f"{'helper':46s} {'M tokens':>9s} {'steps':>6s} {'hours':>6s}")
        for r in rows:
            flag = "   <-- over 60 M: explain" if r["tokens"] > 60e6 else ""
            print(f"{r['helper'][:46]:46s} {r['tokens'] / 1e6:9.1f} {r['steps']:6d} {r['hours']:6.2f}{flag}")
    elif sub_calls:
        counts = collections.Counter(sub_calls)
        print("subagent calls:", ", ".join(f"{k} x{v}" for k, v in counts.most_common()))
    if grand > 450e6:
        print("FILM OVER THE 450 M TARGET (CB_RULES section 11)")

    out_path = args.out or default_out
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "mode": mode,
                "session": sid,
                "log": main_log,
                "total": grand,
                "by_kind": dict(allt),
                "lead": sum(main_tot.values()),
                "steps": main_steps,
                "subagents_invoked": sub_calls,
                "wall_h": round(wall, 2),
                "work_h": round(work, 2),
                "helpers": rows,
            },
            f,
            indent=1,
        )
    print(f"wrote {out_path}")


if __name__ == "__main__":
    main()
