# OpenWiki — scope & maintenance (frontend + crew + workspace)

> User-authored, preserved across regenerations.

## Purpose

The front-of-house half of the Retrieva product wiki: the **Next.js BFF frontend** and the **CrewAI A2A
crew**, plus the **workspace** glue that unifies them with the backend wiki. Agent-optimized durable
context (OKF v0.2).

## Scope — IN

- Frontend: the BFF/runtime-config model, the feature-sliced architecture, the shared layer, how features
  map to backend endpoints, state + data fetching, a11y.
- Crew: the A2A `assess-arrangement` service, the vendored contract, the clause-mapper→gap-analyst→
  control-scorer pipeline, prompt management (Langfuse + Git baseline), safe-degrade, the eval harness.
- Workspace/tooling: search-and-link (MCP), visualize, automate-updates.

## Scope — OUT

- Backend internals — those live in `retrieva-backend/openwiki/`. Link across, don't duplicate.
- Per-component line docs; the human product docs (`retrieva/docs/**` Docusaurus).

## Invariants

1. **The crew's output is PROPOSED, never authoritative** — the backend's human gate decides. Never
   document a crew path that auto-applies a verdict. No evidence → `insufficient_evidence`, never invented.
2. **The A2A contract's source of truth is the backend** (`contracts/a2a/assessArrangement.contract.ts`);
   the crew's `_schema/` is a vendored copy — keep them in sync.
3. **The frontend is env-agnostic** — runtime config (`window.__ENV__` via `src/lib/runtime-env.ts`), no
   `NEXT_PUBLIC_*` baked at build; one image runs in any environment.
4. Ground material claims in `repo://<path>`.

## When regenerating

Keep front matter; bump `generated.at` on body change. Re-verify a page when its cited sources change
(esp. the crew `contract.py`/`crew.py`/`prompts.py` and the frontend `shared/api/*` + `lib/runtime-env.ts`).
