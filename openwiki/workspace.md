---
type: concept
title: Retrieva Workspace — search & link (MCP)
description: >
  The three Retrieva repo wikis (backend, frontend, crew) are grouped into one OpenWiki WORKSPACE so a
  coding agent can search + read across the whole product via MCP, and so facts link across repos.
tags: [workspace, search, link, mcp, openwiki, cross-repo, automate-updates]
sources:
  - repo://openwiki/workspace.members.json
generated: { by: "claude-opus-4-8/openwiki", at: "2026-11-29T00:00:00Z" }
---

# Retrieva Workspace — search & link

Retrieva is one product in three repos. An OpenWiki **workspace** bundles their per-repo wikis into one
named collection so search/read/link span the whole product.

## Members

| Wiki id | Repo | Wiki root |
|---|---|---|
| `retrieva-backend` | `retrieva-backend` | `openwiki/` |
| `retrieva-frontend` | `retrieva` (this) | `openwiki/frontend/` |
| `retrieva-crew` | `retrieva-assessment-crew` | documented in `openwiki/crew/` (this repo) |

Declared in `repo://openwiki/workspace.members.json` (a committed record of intent; the live workspace
config lives under `~/.openwiki` / `OPENWIKI_CONFIG_DIR`).

## Create / use the workspace

Each repo keeps its own wiki; `openwiki link` groups them:

```bash
cd ~/Developer/cloudplateform/RNCP39583      # a dir above all three repos
openwiki link                                 # scans Git repos below, name it "Retrieva", select members
# then, from any member repo:
openwiki workspace use retrieva               # set the active workspace
openwiki workspace current                    # confirm
```

Search scope resolves automatically: a single-workspace member searches that workspace; multi-workspace
members use their active one.

## MCP — how agents query it

OpenWiki exposes **read-only** retrieval tools over MCP (they do NOT trigger generation):

- `openwiki_search` — ranked results for a concrete question (architecture / dependency / "where is X").
- `openwiki_read` — fetch the full sections the agent selected (by `wiki` id + page + section anchor).
- `openwiki_list_workspaces` / `openwiki_list_wikis` — discovery.
- Optional `includeProvenance` (v0.7.3+) returns the sources + claim version history (when a fact was
  recorded) across repos.

Register the OpenWiki MCP server with the coding agent (per OpenWiki docs); then an agent working in any
Retrieva repo can ask one question and get grounded answers spanning backend + frontend + crew.

## Cross-repo linking

Within a repo, concepts link with relative Markdown/wikilinks (`[[frontend/overview]]`). Across repos, a
page points at the sibling wiki by path (e.g. the crew's `_schema/` points at the backend's
`contracts/a2a/assessArrangement.contract.ts`; the frontend's assessment surface points at the backend's
`workflows/assessment-pipeline.md`). The workspace is what makes those cross-repo references resolvable in
search.

## Automate updates (CI)

A scheduled CI job keeps each wiki fresh and opens a PR on drift —
`.github/workflows/openwiki-update.yml` (this repo + `retrieva-backend`):

```yaml
# runs on a schedule; refreshes openwiki/ and opens a PR when it changes
run: openwiki code --update --print
```

`openwiki code --update --print` creates `openwiki/` if missing and refreshes it otherwise (no `--init`
needed in CI). Secrets/vars: the provider API key, `OPENWIKI_PROVIDER`, `OPENWIKI_MODEL_ID` (optionally
`LANGSMITH_API_KEY` for tracing; `OPENWIKI_TELEMETRY_DISABLED=1` to opt out). Updated artifacts: the wiki
Markdown, `openwiki/.claims/`, `AGENTS.md`, and the workflow itself.

See also [[visualize]] for the interactive concept graph.
