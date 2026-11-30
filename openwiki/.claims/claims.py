#!/usr/bin/env python3
"""Grounded Claims for the Retrieva PRODUCT OpenWiki (frontend + crew), OKF v0.2.

Cross-repo: frontend claims are grounded in THIS repo (retrieva); crew claims are grounded in the
sibling repo retrieva-assessment-crew. Each claim tracks the source file's current git blob SHA, so
`check` flags claims whose source drifted and need re-review.

  python3 .claims/claims.py generate
  python3 .claims/claims.py check
"""
from __future__ import annotations
import json, os, subprocess, sys, datetime

# (id, page, statement, [(path, note, repo), ...])  repo: "self" (retrieva) | "crew" (retrieva-assessment-crew)
CLAIMS = [
    ("frontend.runtime-config", "frontend/overview.md",
     "The frontend is env-agnostic: config is read at RUNTIME (getApiUrl/getRuntimeEnv over a server-injected window.__ENV__), with no NEXT_PUBLIC baked at build — so one image runs in any environment.",
     [("frontend/src/lib/runtime-env.ts", "getRuntimeEnv/getApiUrl", "self")]),
    ("frontend.feature-sliced", "frontend/overview.md",
     "The UI is feature-sliced: each product surface is one slice under src/features/<name>/ with api/ (backend calls), queries/ (React Query), components/.",
     [("frontend/src/features", "the feature slices (tree)", "self")]),
    ("frontend.shared-api-client", "frontend/overview.md",
     "A single shared HTTP client (base URL from getApiUrl, {status,message,data} envelope) backs the typed per-feature api modules.",
     [("frontend/src/shared/api/client.ts", "the client", "self")]),

    ("crew.a2a-one-skill", "crew/overview.md",
     "The crew is a standalone A2A service exposing exactly one skill, assess-arrangement, with an Agent Card at /.well-known/agent-card.json and a /healthz probe.",
     [("src/retrieva_assessment_crew/app.py", "A2A app", "crew"), ("src/retrieva_assessment_crew/agent_card.py", "one skill", "crew")]),
    ("crew.contract-vendored", "crew/overview.md",
     "The A2A request/response contract's single source of truth is the backend's Zod definition; the crew's _schema/ is a vendored copy, validated with a Draft7Validator.",
     [("src/retrieva_assessment_crew/contract.py", "vendored schema loader", "crew")]),
    ("crew.pipeline-guardrails", "crew/agents-and-prompts.md",
     "The crew runs clause-mapper -> gap-analyst -> control-scorer; output is PROPOSED not authoritative (the backend human gate decides), and no evidence -> insufficient_evidence, never an invented verdict.",
     [("src/retrieva_assessment_crew/crew.py", "the sequential crew + guardrails", "crew")]),
    ("crew.prompts-git-fallback", "crew/agents-and-prompts.md",
     "The crew's three task prompts are Langfuse-managed with a Git baseline fallback; resolve_prompt returns the Git baseline verbatim when Langfuse is unreachable.",
     [("src/retrieva_assessment_crew/prompts.py", "resolve_prompt + baselines", "crew")]),
]


def _toplevel(start: str) -> str:
    return subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, cwd=start).stdout.strip()


SELF_ROOT = _toplevel(os.path.dirname(os.path.abspath(__file__)))
CREW_ROOT = os.path.join(os.path.dirname(SELF_ROOT), "retrieva-assessment-crew")
ROOTS = {"self": SELF_ROOT, "crew": CREW_ROOT}


def blob_sha(repo: str, path: str) -> str | None:
    root = ROOTS[repo]
    r = subprocess.run(["git", "rev-parse", f"HEAD:{path}"], capture_output=True, text=True, cwd=root)
    return r.stdout.strip()[:12] if r.returncode == 0 else None


def short_head(repo: str) -> str:
    return subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True, cwd=ROOTS[repo]).stdout.strip()


def group():
    pages: dict[str, list] = {}
    for cid, page, st, ev in CLAIMS:
        pages.setdefault(page, []).append((cid, st, ev))
    return pages


def generate():
    claims_dir = os.path.join(SELF_ROOT, "openwiki", ".claims")
    today = datetime.date.today().isoformat()
    miss = 0
    for page, claims in group().items():
        out = {"page": page, "okf_version": "0.2",
               "recordedCommit": {"self": short_head("self"), "crew": short_head("crew")},
               "recordedAt": today, "claims": []}
        for cid, st, ev in claims:
            evidence = []
            for path, note, repo in ev:
                sha = blob_sha(repo, path)
                if sha is None:
                    miss += 1; print(f"  !! missing {repo}:{path} for {cid}")
                evidence.append({"repo": repo, "path": path, "blob": sha, "note": note})
            out["claims"].append({"id": cid, "statement": st, "evidence": evidence})
        dest = os.path.join(claims_dir, page[:-3] + ".json")
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, "w") as f:
            json.dump(out, f, indent=2, ensure_ascii=False); f.write("\n")
    print(f"generated {sum(len(c) for c in group().values())} claims across {len(group())} pages "
          f"(self@{short_head('self')} crew@{short_head('crew')}, {miss} missing)")


def check():
    claims_dir = os.path.join(SELF_ROOT, "openwiki", ".claims")
    stale = fresh = 0
    for dp, _, files in os.walk(claims_dir):
        for fn in files:
            if not fn.endswith(".json"):
                continue
            for c in json.load(open(os.path.join(dp, fn))).get("claims", []):
                for e in c["evidence"]:
                    cur = blob_sha(e["repo"], e["path"])
                    if cur != e["blob"]:
                        stale += 1; print(f"  STALE  {c['id']}  ({e['repo']}:{e['path']}: {e['blob']} -> {cur}) — RE-REVIEW")
                    else:
                        fresh += 1
    print(f"check: {fresh} current, {stale} STALE" + (" ✓ all claims grounded" if stale == 0 else ""))
    sys.exit(1 if stale else 0)


if __name__ == "__main__":
    (generate if (sys.argv[1:2] or ["check"])[0] == "generate" else check)()
