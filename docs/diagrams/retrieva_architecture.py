#!/usr/bin/env python3
"""Retrieva — system architecture (diagram-as-code, mingrammer `diagrams`).

Rebuilds the README ASCII diagram as a rendered PNG + SVG. Light/high-contrast theme; every edge carries
a verb (solid = principal flow, dashed = backing dependency). Closest real icon per node; labels are
authoritative where no vendor icon exists (Qdrant, R2, LiteLLM, Langfuse, CrewAI).

  pip install "diagrams>=0.24,<0.25"   # system dep: graphviz (brew install graphviz)
  python3 retrieva_architecture.py     # -> retrieva_architecture.png + .svg
"""
from diagrams import Diagram, Cluster, Edge
from diagrams.onprem.client import Users
from diagrams.programming.framework import React
from diagrams.programming.language import Nodejs, Python
from diagrams.onprem.database import Postgresql
from diagrams.onprem.inmemory import Redis
from diagrams.generic.storage import Storage
from diagrams.generic.compute import Rack

# Light, high-contrast theme (white bg, dark text, bold edges, >=13pt) — prints + renders on GitHub.
graph_attr = {
    "bgcolor": "white", "fontcolor": "#15223b", "fontsize": "20", "labelloc": "t",
    "pad": "0.6", "nodesep": "0.55", "ranksep": "0.9", "splines": "spline",
}
node_attr = {"fontcolor": "#15223b", "fontsize": "13"}
edge_attr = {"color": "#3a4a66", "fontcolor": "#3a4a66", "fontsize": "12", "penwidth": "1.7"}

with Diagram(
    "Retrieva — System Architecture",
    filename="retrieva_architecture",
    outformat=["png", "svg"],
    show=False,
    direction="LR",
    graph_attr=graph_attr,
    node_attr=node_attr,
    edge_attr=edge_attr,
):
    browser = Users("Browser")

    with Cluster("retrieva  (Next.js BFF)"):
        bff = React("Next.js 16\nBFF")

    with Cluster("retrieva-backend  (system of record + orchestration)"):
        api = Nodejs("Express 5 / Drizzle\nAPI")

    with Cluster("Data"):
        pg = Postgresql("Postgres 17\nrelational SoR")
        qd = Storage("Qdrant\nevidence vectors")
        rd = Redis("Redis / BullMQ\njobs")
        r2 = Storage("Cloudflare R2\nevidence files")

    with Cluster("retrieva-assessment-crew  (CrewAI, A2A)"):
        clause = Python("clause-mapper")
        gap = Python("gap-analyst")
        scorer = Python("control-scorer")
        clause >> Edge(label="maps clauses") >> gap >> Edge(label="finds gaps") >> scorer

    with Cluster("External  (cloud-free EU)"):
        gateway = Rack("LiteLLM gateway\n→ Anthropic / Azure")
        langfuse = Rack("Langfuse\nprompts + tracing")

    # Principal request/data flow (solid).
    browser >> Edge(label="routes-to") >> bff
    bff >> Edge(label="calls (server-side)") >> api
    api >> Edge(label="persists") >> pg
    api >> Edge(label="retrieves (RAG)") >> qd
    api >> Edge(label="queues") >> rd
    api >> Edge(label="retains evidence") >> r2
    api >> Edge(label="orchestrates (A2A gap node)") >> clause

    # Backing dependencies (dashed).
    api >> Edge(style="dashed", label="routes-to-LLM") >> gateway
    scorer >> Edge(style="dashed", label="routes-to-LLM") >> gateway
    api >> Edge(style="dashed", label="prompts + traces") >> langfuse
