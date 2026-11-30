---
okf_version: "0.2"
type: wiki-index
title: Retrieva — Product Wiki (Frontend + Crew + Workspace)
description: >
  Agent wiki for the Retrieva product's front-of-house codebases — the Next.js 16 BFF frontend and the
  CrewAI A2A assessment crew — and the WORKSPACE that ties them together with the backend wiki into one
  searchable, linkable, visualizable, auto-refreshed knowledge base (OpenWiki / OKF v0.2).
tags: [retrieva, frontend, crew, workspace, index, openwiki]
generated: { by: "claude-opus-4-8/openwiki", at: "2026-11-29T00:00:00Z" }
---

# Retrieva — Product Wiki

This is **one wiki for the frontend and the crew**, plus the **workspace** that unifies all three Retrieva
codebases. Read this first, then open source files for detail. Claims cite `repo://<path>`.

## The workspace (one wiki across three repos)

Retrieva is one product in three repos. OpenWiki **workspaces** group their per-repo wikis into one
searchable/linkable unit — see [[workspace]].

| Member wiki | Repo | What it documents |
|---|---|---|
| **Backend** | `retrieva-backend/openwiki/` | SoR + API + orchestration + AI pipeline (23 pages) |
| **Frontend** (here) | `retrieva/openwiki/frontend/` | the Next.js 16 BFF — 20 feature surfaces |
| **Crew** (here) | `retrieva/openwiki/crew/` | the CrewAI A2A `assess-arrangement` service |

> The backend wiki is the center of gravity (`retrieva-backend/openwiki/index.md`). This product wiki
> covers the two front-of-house codebases and the cross-repo glue.

## Map

- **Frontend** — [[frontend/overview]] · [[frontend/feature-surfaces]]
- **Crew** — [[crew/overview]] · [[crew/agents-and-prompts]]
- **Workspace & tooling** — [[workspace]] (search + link, MCP) · [[visualize]] (the concept graph)

## How the three fit together (one request)

```
Browser ─▶ Frontend (Next.js BFF, retrieva/frontend)
             └─ server-side ─▶ Backend API (retrieva-backend) ──┐
                                   assessment `gap` node ──A2A──▶ Crew (retrieva-assessment-crew)
                                                                   returns findings+verdicts+citations
```

The frontend never calls the crew directly; it calls the backend, which orchestrates the crew over A2A at
the assessment `gap` node (`backend → openwiki/workflows/assessment-pipeline.md`).

## Grounded Claims

Material facts are tracked to **versioned git blobs** in [`.claims/`](./.claims/README.md) (cross-repo:
frontend → this repo, crew → `retrieva-assessment-crew`), so source drift is detectable:

```bash
python3 openwiki/.claims/claims.py check      # flag STALE claims; generate to re-ground
```

## Capabilities wired on this wiki

- **Search & link** — grouped into the `Retrieva` workspace; agents query it via the OpenWiki MCP tools
  (`openwiki_search` / `openwiki_read`). See [[workspace]].
- **Visualize** — an interactive concept graph (`openwiki visualize`) + a Git-renderable Mermaid map. See
  [[visualize]].
- **Automate updates** — a scheduled CI job refreshes the wiki and opens a PR on drift. See
  `.github/workflows/openwiki-update.yml` (documented in [[workspace]]).
