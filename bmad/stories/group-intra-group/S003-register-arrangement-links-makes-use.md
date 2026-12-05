---
id: S003-register-arrangement-links-makes-use
title: "Register: B_02.03 arrangement links + entities making use"
status: Draft
type: Story
epic: group-intra-group-provision
milestone: "Group / intra-group ICT provision (RTV-35)"
estimate: 8
labels: [typescript, backend, dora, register, intra-group]
priority: P2
assignee: AndreLiar
repo: retrieva-app/retrieva-backend
initiative: Certification
---

## Story

**As** an auditor, **I want** the register to **link** HQ's master (external) arrangement to the
branches' intra-group arrangements and to **list the entities making use** of each ICT service, **so
that** the umbrella relationship DORA asks for is explicit rather than inferred from separate rows.

## Context (grounded) — this is the sharpest regulatory gap

- `services/registerProjection.ts` builds **B_01, B_02, B_05, subcontracting** only.
- `config/register/rt0201FieldMap.ts` **has `B_02.03` codes** (links between contractual arrangements)
  but **no builder populates them**; there is **no B_03/B_04 "entities making use"** projection.
- Result: HQ's master Microsoft contract and the branches' intra-group rows are **unlinked** facts — an
  examiner can't see that the branch rows are the group's use of the master contract.

## Acceptance criteria

1. **Link model:** a way to express "arrangement A2 (branch, intra_group) derives from master A1" —
   e.g. a nullable `arrangements.master_arrangement_id` (self-ref) or a link table. Chosen per the S001
   ADR; migration added.
2. **`buildB0203`** projects the master ↔ subsequent links into the register (RT.02.01 B_02.03 fields).
3. **"Entities making use"** (B_03/B_04): a projection grouping arrangements by `ict_service` → the set
   of consuming `legal_entities`, exported in the workbook/CSV.
4. The **gaps/completeness** pass (`registerCompletenessRuns` / `buildGaps`) flags an `intra_group`
   arrangement that has **no master link** as a completeness finding.
5. `registerExportService` workbook includes the new tables in `RT0201_TEMPLATE_ORDER`.

## Technical notes

- Keep `registerProjection.ts` **pure** (ADR §2) — the new builders take rows in, emit rows out; the IO
  wrapper (`registerProjectionService.ts`) supplies the links.
- Fan-out (S002) should set `master_arrangement_id` automatically when it generates the branch rows.

## Definition of Done

- Migration + `buildB0203` + makes-use builder + export wiring; L1 (projection purity, grouping) + an
  L2 export snapshot test; completeness rule covered; register docs updated.

## Dependencies

- Depends on S001 (link model in the ADR); pairs with S002 (fan-out sets the link).
