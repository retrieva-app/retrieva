---
type: concept
title: Crew Agents, Prompts & Evaluation
description: >
  The three-agent CrewAI pipeline (clause-mapper → gap-analyst → control-scorer), its evidence-grounding
  guardrails, the Langfuse-managed prompts with a Git baseline fallback, and the evaluation harness.
tags: [crew, crewai, agents, prompts, langfuse, evaluation, guardrails]
sources:
  - crew://src/retrieva_assessment_crew/crew.py
  - crew://src/retrieva_assessment_crew/prompts.py
  - crew://src/retrieva_assessment_crew/tracing.py
  - crew://src/retrieva_assessment_crew/evaluation.py
  - crew://src/retrieva_assessment_crew/mock.py
generated: { by: "claude-opus-4-8/openwiki", at: "2026-11-29T00:00:00Z" }
---

# Crew Agents, Prompts & Evaluation

## The pipeline (sequential, bounded)

`crew://src/retrieva_assessment_crew/crew.py` — three agents run in sequence:

```
clause-mapper ──▶ gap-analyst ──▶ control-scorer
 (contract clauses →   (compare to the      (verdict per control + confidence,
  control refs)         control requirement)  snapped to a KNOWN control id)
```

- The crew maps model-emitted control refs back to **known control ids** (`_snap`-style normalization) so
  verdicts are comparable and map 1:1 into the Register.
- Until the supervisor passes the full control library in the A2A request, the crew uses a compact,
  canonical DORA control catalog as a stable ref taxonomy.
- Output schema matches the backend's in-process engine: `{ findings, verdicts, citations }`.

## Guardrails (non-negotiable)

- **Evidence-grounded** — a verdict must be grounded in supplied evidence refs. **No evidence →
  `insufficient_evidence`**, never an invented verdict.
- **Proposed, not authoritative** — the output is a proposal; the backend's human maker-checker gate
  decides (ADR-AGENT-01).
- **Validated before it leaves** — the response is checked against the vendored wire contract
  ([[overview]]) before emission.

## Prompt management (Langfuse + Git baseline)

`crew://src/retrieva_assessment_crew/prompts.py` — the crew's **three task-description prompts** are brought
under Langfuse, mirroring the backend's `seedLangfusePrompts.ts` governance:

- The Git-committed baseline constants are the **single source of truth** seeded into Langfuse (label
  `latest`); iterate as new Langfuse versions, roll out by **relabelling** (never hand-edit a pod).
- `resolve_prompt` reads the version at `LANGFUSE_PROMPT_LABEL` (dev = `latest`) and, when Langfuse is
  unreachable/disabled, **returns the Git baseline verbatim** — behaviour is identical to the pre-Langfuse
  crew. (Same resilience principle as the backend — see its `integrations/llm-gateway-and-prompts.md`.)
- **Variable convention (subtle):** CrewAI fills single-brace `{controlLibraryVersion}` / `{clauses}` /
  `{evidenceRefs}` at kickoff (left LITERAL for CrewAI); the one runtime value injected here — `{{catalog}}`
  — is a Langfuse **Mustache** (double-brace) variable, compiled by this module *before* CrewAI sees the
  text. Don't confuse the two brace conventions.
- The module is **pure** — no side-effect imports; Langfuse/tracing are imported lazily inside
  `resolve_prompt` so importing it costs nothing.

## Tracing & evaluation

- `crew://src/retrieva_assessment_crew/tracing.py` — agent-span tracing (Langfuse), lazily wired.
- `crew://src/retrieva_assessment_crew/evaluation.py` — the eval harness for the crew's assessment quality.
- `crew://src/retrieva_assessment_crew/mock.py` — the deterministic mock behind the `_assess` seam (the
  RTV-80 behaviour), used for tests + safe-degrade.

## Agent notes

- Changing the request/response shape means editing the **backend** Zod contract first, regenerating the
  schema, then re-vendoring into the crew `_schema/` ([[overview]]).
- To change crew behaviour, iterate the **prompts** (Langfuse versions), not the baseline pod — the Git
  baseline is the fallback, not the live prompt in prod.
