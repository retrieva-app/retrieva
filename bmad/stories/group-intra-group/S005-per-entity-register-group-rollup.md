---
id: S005-per-entity-register-group-rollup
title: "Per-entity register view + group consolidation roll-up"
status: Draft
type: Story
epic: group-intra-group-provision
milestone: "Group / intra-group ICT provision (RTV-35)"
estimate: 5
labels: [typescript, frontend, dora, register, intra-group]
priority: P3
assignee: AndreLiar
repo: retrieva-app/retrieva
initiative: Certification
---

## Story

**As** a compliance officer in a group, **I want** to view **each branch's own filed register** and a
**consolidated group register**, **so that** every financial entity can produce the register DORA
requires it to file, and the group has one roll-up view.

## Context (grounded)

- `concentrationService.computeConcentration(..., legalEntityId)` **already slices natively** per entity;
  the register projection is built per entity. What's missing is the **UX** to pick an entity and to
  consolidate.

## Acceptance criteria

1. An **entity selector** on the Register of Information page (and Concentration page) — HQ, each branch,
   or "Group (consolidated)".
2. Selecting a branch scopes the register + concentration to that `legalEntityId` (the branch's own
   filed view); intra-group rows show HQ as provider with the derived chain.
3. **Group (consolidated)** shows all entities' arrangements with the B_02.03 links (from S003) visible,
   and concentration across the whole hierarchy.
4. Export respects the selected scope (per-entity CSV/workbook vs consolidated).
5. **i18n EN/FR strict key parity**; **a11y** (axe gate) passes; empty/loading states handled.

## Technical notes

- Frontend-only consumption of existing + S003 endpoints; thread `legalEntityId` through the register
  query like the chat org/entity scope already does.
- Reuse the dense-list / page-header patterns already in the app; no new design system.

## Definition of Done

- Entity selector + scoped register/concentration + export; i18n parity verified (EN+FR build); axe
  e2e green; live-verified against dev with ≥2 entities.

## Dependencies

- Depends on S001–S003 (data + links); S004 improves the chain shown.
