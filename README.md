# ModelHub

A model lifecycle platform for UK retail banking: behavioural models for deposits and mortgages (NMD core/volatile split, deposit beta, runoff, prepayment, churn), run by a governed fleet of AI agents with human approval gates, built on top of ZiStats.

**Core rule: agents do the work; humans make the decisions.** Every decision with regulatory or financial weight stops at a named person (PRA SS1/23).

## Who it is for

| Group | What they get |
|---|---|
| Product Owner | Backlog and roadmap, request intake, acceptance checklist |
| Stakeholders (Treasury, Risk, Product, Finance, ALCO) | Results dashboard, scenario and what-if tool, plain-English Q&A |
| SMEs | Review and sign-off, assumption overrides, stress scenario builder |
| Data scientists and Model Validation | Model monitoring (drift, back-tests, data quality) |
| Risk and Compliance | IRRBB, IFRS 9, Basel and SS1/23 views, regulatory calendar, findings tracker |

## Folder layout

```
modelhub/
├── README.md                  this file
├── docs/
│   ├── platform-overview.md   roles, SMEs, RACI, deliverables, UI features
│   ├── agent-fleet.md         agents, human gates, harness, roll-out, risks
│   ├── zistats-reuse.md       what ZiStats already provides vs. what to build
│   ├── product-portfolio.md   7 products + add-on, buyers, features, go-to-market order
│   └── market-research.md     existing vendors and where ModelHub fits
├── data/                      role tables as CSV (stakeholders, PO, workflow, SMEs, RACI, deliverables)
└── design/
    ├── canvas.json            layout of the UI design canvas
    └── screens/*.dc.html      source of the 10 UI screens (Design Component format)
```

## Live artifacts (claude.ai)

- UI design canvas (10 screens): https://claude.ai/artifact/8cs9t7wgcQjv1BvGSEnmRH
- Agent fleet whiteboard: https://claude.ai/artifact/9kUCuRbB1PC6wMNuP7Wbg6
- Roles & products spreadsheet: https://claude.ai/artifact/3ecWf3KSPzYaqe17KyVbmp
- UI features doc: https://claude.ai/artifact/NcFJzDbLAMoKpzFJGNbZCT

## Starting point

ZiStats (`../zistats_new`) already has the agent workflow engine, approval points, sandboxed code execution, Langfuse tracing and computed number checks. ModelHub adds the banking layer on top: survival and deposit-beta models, a model-risk register, role-based sign-off, drift monitoring and regulatory content. See `docs/zistats-reuse.md`.

All figures in the designs are illustrative sample data.
