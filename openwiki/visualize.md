---
type: concept
title: Visualize — the Retrieva concept graph
description: >
  How to see the Retrieva wiki as a graph: a Git-renderable Mermaid map of the product's concepts across
  the three wikis, plus how to run OpenWiki's interactive node-graph visualizer (openwiki visualize).
tags: [visualize, graph, mermaid, concept-map, openwiki]
sources:
  - repo://openwiki/index.md
generated: { by: "claude-opus-4-8/openwiki", at: "2026-11-29T00:00:00Z" }
---

# Visualize — the Retrieva concept graph

## Interactive (OpenWiki visualizer)

OpenWiki ships an interactive node-graph + live Markdown reader:

```bash
openwiki visualize                 # serves http://127.0.0.1:4321 (graph + reader, auto-refresh on edit)
openwiki visualize openwiki --port 4400 --no-open
openwiki visualize --export ./openwiki/_site   # static index.html + client.js + styles.css + graph.json
```

The static export (`--export`) drops an `index.html` + `graph.json` you can publish to GitHub Pages or
embed in MkDocs; deep-link a node with `#page=<id>`. (It loads graph libraries from a CDN, so the viewer
needs internet.)

## Static map (renders on GitHub)

The product concept graph — three member wikis and the key cross-links:

```mermaid
graph TD
  subgraph FE["frontend wiki (retrieva)"]
    FO[frontend/overview]
    FS[feature-surfaces]
  end
  subgraph BE["backend wiki (retrieva-backend)"]
    AO[architecture/overview]
    DM[domain-model]
    AZ[authorization-model]
    DL[data-layer]
    AP[assessment-pipeline]
    AL[arrangement-lifecycle]
    EV[evidence-ingestion-rag]
    RC[cross-source-reconciliation]
    RG[register-of-information]
    EQ[exception-queues]
    LLM[llm-gateway-and-prompts]
    OS[object-storage]
    AJ[async-jobs]
  end
  subgraph CR["crew wiki (retrieva-assessment-crew)"]
    CO[crew/overview]
    CA[agents-and-prompts]
  end

  FO --> FS
  FS -->|calls endpoints| AO
  AO --> DM & AZ & DL
  DM -->|projected to| RG
  AP -->|A2A gap node| CO
  CO --> CA
  AP --> EQ
  AL -->|requires| AP
  EV --> AP
  EV --> OS
  RC --> EQ
  RG --> EQ
  AP --> LLM
  CA --> LLM
  RG --> AJ
  AZ -.enforces SoD on.-> EQ

  classDef be fill:#e8f0fe,stroke:#4472c4;
  classDef fe fill:#e6f4ea,stroke:#34a853;
  classDef cr fill:#fff4e5,stroke:#f29900;
  class AO,DM,AZ,DL,AP,AL,EV,RC,RG,EQ,LLM,OS,AJ be;
  class FO,FS fe;
  class CO,CA cr;
```

**Reading it:** the frontend (green) calls the backend (blue); the backend's domain model projects the
Register and its assessment pipeline fans out to the exception queues and — at the `gap` node — to the crew
(orange) over A2A. Authorization enforces SoD on every exception queue.

## Keep it current

Regenerate the interactive graph any time (`openwiki visualize`); update this Mermaid map when a page/edge
is added or removed. The [[workspace]]'s automate-updates CI will refresh pages (and re-ground claims) on a
schedule.
