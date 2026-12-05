---
id: S002-intra-group-provision-fanout
title: "Fan-out an HQ-provided service to multiple branches"
status: Draft
type: Story
epic: group-intra-group-provision
milestone: "Group / intra-group ICT provision (RTV-35)"
estimate: 5
labels: [typescript, backend, frontend, dora, intra-group]
priority: P2
assignee: AndreLiar
repo: retrieva-app/retrieva-backend
initiative: Certification
---

## Story

**As** a compliance officer, **when** HQ provides an ICT service (e.g. M365) to several branches,
**I want** to apply it to the selected/all child entities in one action, **so that** I don't hand-enter
one arrangement per branch and can't forget one.

## Context (grounded)

- The schema is **one arrangement = one consuming legal entity**, so HQ-provides-to-N-branches is N+1
  rows (A1 external HQ↔vendor + one `intra_group` row per branch). This is correct but entirely manual.
- Child entities are discoverable via `legal_entities.parent_entity_id`.

## Acceptance criteria

1. Given an HQ-sourced ICT service (an existing HQ `external` arrangement, or an HQ-provider service),
   the user **selects target branches** (all children of HQ, or a subset) and generates **one
   `intra_group` arrangement per selected branch** (via the S001 provider-resolution path).
2. **Idempotent** — re-running after a new branch is added creates only the missing arrangements;
   existing ones are untouched (no duplicates).
3. Each generated arrangement is **audit-logged** (`action_audit` / `audit_log`) with the HQ source +
   target entity.
4. Entity isolation respected (only children within the caller's org/entity scope are targetable).
5. A minimal UI affordance (backend-first; the frontend trigger can be a follow-up) — at least an API
   endpoint + request/response contract, with the UI listed as in-scope if time allows.

## Technical notes

- Reuse S001's group-entity → provider_node resolution; do NOT duplicate HQ nodes.
- A dry-run/preview (what will be created) is a nice-to-have for operator trust.

## Definition of Done

- API + service with L1 (fan-out set math, idempotency) + L2 (real DB: fan-out to 2 branches, re-run
  adds 0) tests; audit entries asserted.

## Dependencies

- Depends on S001.
