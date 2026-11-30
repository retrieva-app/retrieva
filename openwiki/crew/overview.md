---
type: architecture-overview
title: Crew Overview — the A2A assess-arrangement service
description: >
  The CrewAI assessment crew is a standalone, stateless A2A service exposing exactly one skill,
  assess-arrangement. It validates every request/response against a contract whose source of truth is the
  backend, and degrades safely to insufficient-evidence when no LLM is available.
tags: [crew, a2a, agent-card, contract, stateless, safe-degrade, litellm]
sources:
  - crew://src/retrieva_assessment_crew/app.py
  - crew://src/retrieva_assessment_crew/agent_card.py
  - crew://src/retrieva_assessment_crew/executor.py
  - crew://src/retrieva_assessment_crew/contract.py
  - crew://src/retrieva_assessment_crew/settings.py
  - crew://src/retrieva_assessment_crew/_schema/
generated: { by: "claude-opus-4-8/openwiki", at: "2026-11-29T00:00:00Z" }
---

# Crew Overview — the A2A `assess-arrangement` service

## What it is

A standalone Python service (`retrieva-assessment-crew`) that the backend calls over **A2A**
(agent-to-agent) from the assessment `gap` node. It is the **only place autonomy lives** (ADR-AGENT-01):
a bounded, sequential CrewAI crew whose output is **PROPOSED, never authoritative** — the backend's human
gate decides ([[../../openwiki/workflows/exception-queues]] in the backend wiki).

## A2A surface

`crew://src/retrieva_assessment_crew/app.py` builds an `A2AStarletteApplication` (Starlette ASGI) with:

- the **Agent Card** at `/.well-known/agent-card.json` (+ a `/.well-known/agent.json` alias for older
  clients) — built in `crew://src/retrieva_assessment_crew/agent_card.py`;
- a JSON-RPC request handler + an in-memory task store;
- a plain `/healthz` probe.

It advertises **exactly one skill: `assess-arrangement`** ("Given clauses + evidence refs + a
control-library version, return findings, verdicts, citations").

## The executor seam

`crew://src/retrieva_assessment_crew/executor.py` is the `AgentExecutor`: it reads the structured request
from the inbound A2A message (a `DataPart`), calls `_assess`, **validates the response against the wire
contract**, and emits it as a `DataPart`. `_assess` is the single seam — swapping the mock for the real
CrewAI crew (RTV-81) changed only `_assess`; all the A2A plumbing stayed.

## The contract (source of truth = the backend)

`crew://src/retrieva_assessment_crew/contract.py` + `_schema/`: the request/response shape's **single
source of truth is the backend's Zod contract** (`retrieva-backend/contracts/a2a/assessArrangement.contract.ts`),
which generates the JSON Schema committed there. The crew carries a **vendored copy** of those schemas
under `_schema/` and validates with a `Draft7Validator`. **Keep them in sync** (a future cross-repo CI
drift check is noted in the code) — never hand-edit the vendored schema independently.

## Stateless + safe-degrade

- **Stateless**, holds **no DB credentials** (`crew://src/retrieva_assessment_crew/settings.py`) — env-driven
  so one image runs dev + prod (secrets via ESO→Vault at deploy).
- **Safe-degrade**: when no LLM is configured (local dev / creds absent), the crew returns an
  **insufficient-evidence** response instead of crashing — so the service is runnable and testable without
  live LLM infra.

## Where the LLM goes

Chat runs through the **LiteLLM gateway** (same gateway as the backend — see the backend wiki's
`integrations/llm-gateway-and-prompts.md`). See [[agents-and-prompts]] for the agents + prompt management.
