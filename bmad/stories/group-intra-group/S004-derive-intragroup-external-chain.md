---
id: S004-derive-intragroup-external-chain
title: "Auto-derive the intra-group to external provider chain"
status: Draft
type: Story
epic: group-intra-group-provision
milestone: "Group / intra-group ICT provision (RTV-35)"
estimate: 5
labels: [typescript, backend, dora, concentration, intra-group]
priority: P2
assignee: AndreLiar
repo: retrieva-app/retrieva-backend
initiative: Certification
---

## Story

**As** a risk officer, **I want** the chain **branch → HQ → Microsoft** to be derived automatically,
**so that** a branch's register doesn't dead-end at "HQ" and concentration rolls the ultimate provider
(Microsoft) up across the whole group without manual edges.

## Context (grounded)

- `provider_dependencies` is the directed node→node subcontracting graph; `concentrationService.ts`
  shared-substrate = any node reached by **≥2 distinct top-level providers** (`GROUP BY child_node_id`).
- Today the `HQ → Microsoft` edge is **hand-drawn**; if omitted, the branch chain is incomplete and
  Microsoft is under-counted in concentration.

## Acceptance criteria

1. When an `intra_group` arrangement (branch → HQ, service **S**) exists **and** HQ has an `external`
   arrangement for the **same** service **S**, the `provider_dependencies` edge **HQ-node →
   external-provider-node** is **created/maintained automatically** (idempotent; deduped).
2. A **manual override / confirmed edge** is respected (never clobber a human-confirmed relationship).
3. Concentration (`computeConcentration`) then surfaces the external provider (Microsoft) as a
   **shared-substrate / concentration point across entities**; verified both org-wide and with the
   per-`legalEntityId` native slice.
4. Removing the intra_group or master arrangement **retracts** the derived (non-confirmed) edge.

## Technical notes

- Trigger the derivation on arrangement create/update (service hook), not a batch job, so the graph is
  always consistent; keep it idempotent (the edge uniq index already exists:
  `provider_deps_edge_uniq`).
- Only **derived** edges are auto-managed; `confirmed = true` edges are owned by humans.

## Definition of Done

- Derivation service + hook; L1 (edge set math, override protection) + L2 (real DB: intra_group + master
  → edge appears; concentration GROUP BY counts Microsoft once across entities) tests.

## Dependencies

- Depends on S001; strengthened by S002 (fan-out) + S003 (links).
