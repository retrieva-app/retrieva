---
id: S001-intra-group-arrangement-provider
title: "Intra-group arrangement with a group entity as provider"
status: Draft
type: Story
epic: group-intra-group-provision
milestone: "Group / intra-group ICT provision (RTV-35)"
estimate: 5
labels: [typescript, backend, dora, register, intra-group]
priority: P2
assignee: AndreLiar
repo: retrieva-app/retrieva-backend
initiative: Certification
---

## Story

**As** a compliance officer in a group, **I want** to record that a branch receives an ICT service from
our HQ (a group entity) as an **intra-group arrangement** with HQ as the provider, **so that** the
branch's Register of Information reflects the real DORA relationship (RT.02.01 B_03 intra-group).

## Context (grounded)

- `db/schema/legalEntities.ts` already has `parent_entity_id` (self-ref hierarchy) + `is_group_entity`.
- `db/schema/arrangements.ts` has `arrangement_type ∈ {external, intra_group}` + `providerId →
  provider_nodes`.
- `db/schema/providerDependencies.ts` — `provider_nodes.kind ∈ {workspace, external}`; no value for a
  **group/internal provider** (HQ).
- Today: creating an `intra_group` arrangement and the HQ-as-provider node is **manual**; nothing
  validates that an intra-group provider is actually a group entity of the same org.

## Acceptance criteria

1. **ADR authored** (`retrieva-backend/docs/` or `retrieva/docs/docs/architecture/`) deciding the
   canonical representation: **intra-group reprovisioning** (branch→HQ `intra_group` + HQ→ultimate
   external chain) vs **umbrella contract** (one external HQ↔vendor arrangement, branches "make use").
   This story implements the chosen default; the ADR records the trade-off + the regulator mapping.
2. A **group legal entity** (`is_group_entity = true`) can be named as the provider of an `intra_group`
   arrangement — a `provider_node` representing that entity is **auto-provisioned/linked** (deduped per
   org by canonical name), with a `kind` that marks it internal/group (enum value added if needed).
3. **Guard:** creating an arrangement with `arrangement_type='intra_group'` requires the provider to
   resolve to a group entity of the **same org**; `external` forbids a group-entity provider. Invalid
   combinations are rejected (400) with a clear message.
4. Entity isolation preserved — the consuming `legalEntityId` is the branch; tenant/entity scope
   (`entityScopeCondition`) is respected on read and write.
5. The register projection's `_isIntraGroup` flag (`services/registerProjection.ts` B_02) is correct for
   the new rows.

## Technical notes

- Likely a small enum addition (`providerNodeKindEnum` in `db/schema/enums.ts`) → Flyway/Drizzle
  migration. Prefer reusing `arrangement_type` semantics over a new flag where possible (ADR decides).
- Reference the dedup logic in `providerDependencies.ts` (canonical_name) so HQ appears **once**.

## Definition of Done

- Migration (if enum/column change) applied at boot; L1 unit (provider resolution + guard) **and** L2
  integration (real Postgres: create intra_group arrangement, assert isolation + projection flag);
  ADR committed; openwiki/register docs note the intra-group path.

## Dependencies

- Blocks S002, S003, S004.
