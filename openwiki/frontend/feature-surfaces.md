---
type: concept
title: Feature Surfaces
description: >
  The 20 feature slices of the frontend and the backend endpoints/workflows each one drives. Use this as
  the map from "what the user sees" to "where the logic lives".
tags: [frontend, features, endpoints, mapping, bff]
sources:
  - repo://frontend/src/features
  - repo://frontend/src/app
generated: { by: "claude-opus-4-8/openwiki", at: "2026-11-29T00:00:00Z" }
---

# Feature Surfaces

Each surface is a slice under `repo://frontend/src/features/<name>/` (api + queries + components) and a
route under `repo://frontend/src/app/(dashboard)/`. The backend column links to where the logic actually
lives (in the backend wiki).

| Feature slice | What the operator does | Backend workflow/endpoints |
|---|---|---|
| `command-center` / `overview` | the AI "command center" landing + live KPIs | aggregates the inboxes + dashboard |
| `arrangements` | register/import arrangements, intake, onboarding, detail | `/api/v1/arrangements`, `/arrangement-graph`, `/contract`; lifecycle → backend `workflows/arrangement-lifecycle.md` |
| `assessments` / `assessment-runs` | run a DORA assessment, watch the StateGraph gate, review findings | `/api/v1/assessment-runs`, `/arrangements/:id/findings`; backend `workflows/assessment-pipeline.md` |
| `decision-inbox` | the unified maker-checker queue (findings + risks) | the decision queue; backend `workflows/exception-queues.md` |
| `approval-center` | approve assessment-run gates / decisions | `/api/v1/approvals` |
| `risk-register` | track remediation risks | `/arrangements/:id/risks` |
| `register` | the Register of Information (RT.02.01) + export | `/api/v1/register`, `/register/export`; backend `workflows/register-of-information.md` |
| `concentration` | provider concentration / SPOF | `/api/v1/concentration` |
| `exit-strategy` | draft exit blueprints / provider matches | `/api/v1/exit-strategy` |
| `audit-readiness` | overdue/freshness/coverage/deadlines + evidence packs | `/api/v1/reportability/*` |
| `surveillance` | CTPP surveillance events | `/api/v1/surveillance` |
| `contract-amendments` | Art.30 amendment redlines | `/api/v1/amendments` |
| `evidence` | upload + checklist + collection requests | `/arrangements/:id/evidence*`; backend `workflows/evidence-ingestion-rag.md` |
| `questionnaires` | vendor DDQ | `/api/v1/questionnaires`, `/ddq-contradictions` |
| `discovery` | AI-assisted estate discovery / generic ingestion | `/api/v1/discovery` |
| `evaluations` | software/vendor evaluation (pre-selection) | `/api/v1/evaluations` |
| `workspaces` | the legacy per-vendor workspace view | `/api/v1/workspaces` |
| `chat` | the assistant surface | the RAG/chat endpoints |
| `settings` | org/user/security settings | `/api/v1/organizations`, auth |

> A **reconciliation-inbox** surface is not yet built (the engine is API-only — backend
> `workflows/cross-source-reconciliation.md`). That is a known frontend gap.

## Adding a surface (the pattern)

1. `features/<name>/api/<name>.ts` — typed calls via `shared/api/client.ts`.
2. `features/<name>/queries/*` — React Query hooks.
3. `features/<name>/components/*` — the UI; route under `app/(dashboard)/<name>/page.tsx`.
4. Keep it env-agnostic (use `getApiUrl()`), server-side auth, and the `{status,message,data}` envelope.
