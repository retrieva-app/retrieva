# Sprint — Group / intra-group ICT provision (RTV-35)

**Product:** Retrieva (RNCP39583) · **Initiative:** Certification · **Board:** Retrieva

## Why

The data model is **group-ready but the group _features_ are deferred** (`legalEntities.ts` ADR §8 /
RTV-35): the columns exist (`legal_entities.parent_entity_id`, `is_group_entity`,
`arrangements.arrangement_type ∈ {external, intra_group}`), but v1 runs effectively one entity per org.
The real-world scenario that exposes the gap: **HQ procures M365/Azure from Microsoft and provides them
to every branch, while branches also source their own local SaaS** (direct, or via an external
prestataire). Today that picture is *storable* but **manual, unlinked, and not projected** the way a
DORA examiner reads it.

## The gap (what this sprint closes)

| # | Gap | Story |
|---|---|---|
| 1 | No API to record an **intra-group arrangement** with a group entity (HQ) as provider; HQ-as-provider node is hand-made | S001 |
| 2 | No **fan-out** — HQ-provides-to-N-branches must be hand-entered as N arrangements | S002 |
| 3 | **B_02.03 links** (master ↔ subsequent intra-group) + **"entities making use"** are not projected (template has the codes, no builder) | S003 |
| 4 | The **intra-group → external chain** (HQ → Microsoft) is a manual dependency edge, not derived | S004 |
| 5 | No **per-entity register view** / group consolidation roll-up in the UX | S005 |

## Sequence

`S001 (model + ADR)` → `S002 (fan-out)` + `S004 (chain derivation)` → `S003 (register links)` →
`S005 (UX)`. S001 carries the architecture decision (intra-group reprovisioning vs umbrella contract)
as an ADR; S003 depends on it.

## Delivery path

**Path C** for S001/S003 (schema + register-projection changes cross a data/architecture boundary → ADR
+ migration + L2 tests). S002/S004/S005 are Path B. Scale the artefacts accordingly (`bmad-compliance.md`).

## ⚠️ Sync caveat (post-migration)

These are the **authoritative BMAD story files**. The old auto-sync-to-GitHub-Project pipeline lived in
the now-**suspended** `andrelair-platform` org and is **not wired** on `retrieva-app`; `repo:` points at
the correct new member repos but no board auto-population happens until a Project + sync is stood up on
`retrieva-app` (a separate, paced step). Treat the `.md` files as the source of truth.
