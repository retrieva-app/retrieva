# AGENTS.md — retrieva

Context bridge for any coding agent (Claude Code, Codex, …). Kept **tiny on purpose**: the code is
the source of truth; this states only what the repo *can't* (policy, catches, pointers). No repo
overview/stack/tree here — it's derivable and rots.

## What this repo is
The Retrieva **product/frontend + product-docs repo**. The backend lives in `retrieva-backend`; the
Python A2A crew lives in `retrieva-assessment-crew`. Each source repo builds + proves its own image
(`ghcr.io/retrieva-app/<name>`). Local dev runs the whole stack via **Docker Compose**
(`retrieva-app/docker-compose.shared.yml`, run with `--env-file ../shared-infra/.env`). There is **no
cluster** — the old minicloud k3s / Kargo / Harbor / `minicloud-gitops` platform was retired; ignore
any lingering reference to it. The org is **`retrieva-app`** (the old `andrelair-platform` is dead).

## Project wiki (read first)

The OpenWiki (AI-maintained, source-grounded), the product docs, and the BMAD stories were **moved out of
this repo** into the **retrieva-app workspace** at `../documentation/{openwiki, traditional-docs, bmad}`.
Consult the OpenWiki there before grepping the codebase.

Invariants it enforces: the crew's output is **proposed, not authoritative** (human gate decides); the
A2A contract's source of truth is the **backend** (`contracts/a2a/assessArrangement.contract.ts`); the
frontend is **env-agnostic** (runtime config via `window.__ENV__`, no baked `NEXT_PUBLIC`).

## Source of truth / state
`git log` / `git status` + the **Retrieva GitHub Project board (#2)**. No CURRENT-STATE/HANDOFF doc —
verify any handoff against the repo (the repo wins). A local `CLAUDE.md`, if present, is **never committed**.

## Hard rules
- **CI builds + proves only.** On `main`, CI lints + runs the vitest suite + builds the Docker image,
  then signs (keyless cosign) + SBOMs and pushes to **`ghcr.io/retrieva-app`** (SHA tags). No Harbor,
  no Tailscale, no Kargo, no gitops promotion — deployment is Docker Compose (local now; a Contabo VPS
  is the planned prod target — do **not** assume a cluster or edit a gitops repo).
- **Commits:** **Conventional Commits**, **all-lowercase subject**, no trailing period, body lines
  **≤100 chars** (husky/commitlint enforced — use multiple `-m`). Commits are **unsigned** (the
  new account has no GPG key; `git -c commit.gpgsign=false`). `main` is **not** branch-protected, but
  **pre-push runs `npm run test:run`** and aborts on failure.
- **Secrets:** local dev secrets live in `shared-infra/.env` (gitignored) + CI secrets (`GITOPS_TOKEN`
  = a `write:packages` PAT for org packages). Never hardcode/commit a secret.
- **Node 22 LTS** (`.nvmrc` + `engines`). **LLM calls go through the shared LiteLLM gateway**
  (shared-infra) — never call a provider directly. **Smallest safe change;** don't rewrite working
  architecture or delete tests.

## Catches
- **Turbopack `next build` flakes** non-deterministically (`next/font/google queries have exactly one
  entry`) in Docker + CI — it's not a code bug; **retry** the build.
- The frontend must stay **env-agnostic** (API URL injected at runtime, not baked) so one image runs
  everywhere.
- `gh pr create/merge` has glitched — fall back to `gh api .../pulls` + `/merge` (REST).
- `release.yml` (release-please) needs the org setting **"Allow GitHub Actions to create and approve
  pull requests"** (org-level, UI-only) or it fails at PR creation.

## Start-of-task
`git status` → smallest safe change → run the repo's tests/lint/build → PR (or commit to `main`; it's
unprotected). Pick a **BMAD delivery path** by size (A/B/C/E) — a one-line fix needs no PRD. Retrieva
docs + BMAD stories live in the retrieva-app workspace at `../documentation/`.
