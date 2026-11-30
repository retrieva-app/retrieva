---
type: architecture-overview
title: Frontend Overview
description: >
  The Retrieva frontend — a Next.js 16 App Router BFF that is env-agnostic (runtime config, no baked
  NEXT_PUBLIC), feature-sliced (src/features/*), backed by a shared layer (src/shared/*) and lightweight
  stores, serving the DORA operator surfaces.
tags: [frontend, nextjs, bff, runtime-config, feature-sliced, state, architecture]
sources:
  - repo://frontend/src/lib/runtime-env.ts
  - repo://frontend/src/shared/api/client.ts
  - repo://frontend/src/shared/server/auth-session.ts
  - repo://frontend/src/state/index.ts
  - repo://frontend/src/app
  - repo://frontend/package.json
generated: { by: "claude-opus-4-8/openwiki", at: "2026-11-29T00:00:00Z" }
---

# Frontend Overview

## Stack

**Next.js 16** (App Router) + React + TypeScript (`repo://frontend/package.json`). The browser app for the
DORA operator — it renders the arrangement graph, assessments, decision inbox, register, concentration,
exit strategy, audit readiness, and the rest ([[feature-surfaces]]).

## BFF + env-agnostic runtime config (important)

The frontend is a **backend-for-frontend**: user actions call Next route handlers / server components,
which call the Retrieva backend. Two consequences an agent must respect:

- **No `NEXT_PUBLIC_*` baked at build.** Config is read at **runtime** — `repo://frontend/src/lib/runtime-env.ts`
  exposes `getRuntimeEnv()`/`getApiUrl()` reading a server-injected `window.__ENV__`. So **one image runs
  in any environment** (dev/prod differ only by injected env), which is what lets the platform promote one
  immutable artifact. Never reintroduce build-time public env for the API URL.
- **Server-side auth/session** — `repo://frontend/src/shared/server/auth-session.ts` holds the
  session/token server-side; the browser talks to the BFF, not directly to the API with a bearer in JS.

## Layout (feature-sliced)

```
src/
  app/            App Router — route groups (auth)/, (dashboard)/, + contact, pricing
  features/<f>/   ONE slice per product surface — api/ (backend calls), queries/ (react-query hooks),
                  components/ (the UI). ~20 features.
  shared/         cross-feature layer — api/ (client + typed endpoint modules), hooks, providers,
                  realtime, server, ui, i18n, utils, constants
  state/          lightweight stores — auth-store, ui-store, workspace-store
  entities/ lib/ components/ types/ stories/ tests/
```

### A feature's anatomy (e.g. `arrangements`)

`repo://frontend/src/features/arrangements/` →
- `api/arrangements.ts`, `api/onboarding.ts` — typed calls to the backend endpoints.
- `queries/use-arrangements-query.ts`, `queries/use-onboarding.ts` — React Query hooks (caching/refetch).
- `components/*` — the pages/dialogs (`arrangements-page`, `arrangement-detail-page`, `arrangement-form`,
  `intake-dialog`, `document-triage-dialog`, `onboarding-panel`, …).

This slice shape repeats for every feature — see [[feature-surfaces]].

## The shared API layer

`repo://frontend/src/shared/api/client.ts` is the single HTTP client (base URL from `getApiUrl()`, response
envelope `{status,message,data}` matching the backend). Typed endpoint modules live beside it
(`shared/api/{auth,billing,organizations}.ts`) and per-feature in `features/*/api/*`.

## State

Small client stores (`repo://frontend/src/state/index.ts`): `auth-store`, `ui-store`, `workspace-store`.
Server data is owned by React Query (per-feature `queries/*`), not duplicated into global state.

## Where to go next

- The surfaces + their backend endpoints → [[feature-surfaces]]
- What the assessment surface drives on the backend → the backend wiki's assessment pipeline
  (`retrieva-backend/openwiki/workflows/assessment-pipeline.md`).
