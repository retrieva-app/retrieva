# OpenWiki — change log (frontend + crew + workspace)

Reserved OKF scaffolding (not a concept). Newest first.

## 2026-11-29 — initial generation

- Generated the Retrieva product wiki: `frontend/` (overview, feature-surfaces), `crew/` (overview,
  agents-and-prompts), plus `workspace.md` (search-and-link / MCP) and `visualize.md` (concept graph).
- Established the `Retrieva` **workspace** grouping the three member wikis (backend + frontend + crew).
- Added the `automate-updates` CI workflow (`.github/workflows/openwiki-update.yml`) and `AGENTS.md`
  wiring (this repo + the crew repo).
- Grounded against: `retrieva/frontend` (Next.js 16, 20 features) and `retrieva-assessment-crew` (CrewAI
  A2A, `assess-arrangement`).
- Author: claude-opus-4-8/openwiki.
