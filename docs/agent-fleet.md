# Agent fleet and harness

**Agents do the work; humans make the decisions.** Full autonomy is not allowed in this setting:

- PRA SS1/23 needs named, accountable Senior Managers and independent validation.
- The agents are models too: they must be inventoried, tiered, validated and monitored.
- Hedge sizes, FTP rates, IFRS 9 overlays and ALCO decisions need a person who answers for them.

## Agents and gates

| Agent | Does on its own | Human gate | ZiStats |
|---|---|---|---|
| Intake agent | Turns stakeholder requests into backlog items, drafts acceptance criteria | PO approves backlog | extend (AI chat) |
| Data agent | Pulls data, quality checks, features | Data owner approves new sources | exists (Data, DQ, DB agents) |
| Modelling agents (parallel) | Build and back-test candidates | Data scientist picks model | extend (add survival, beta) |
| SME co-pilot | Checks domain rules, drafts the review | SME signs off | new (domain rules) |
| Validation agent | Independent tests in a separate harness | Model Validation approves | extend (Hypothesis agent) |
| Documentation agent | Drafts model docs and change log | Owner reviews | extend (Insight agent) |
| Monitoring agent | Daily drift and back-test checks, opens issues | PO approves retraining | new (scheduler exists) |
| Explainer agent | Answers stakeholders from approved outputs only | None (read-only) | exists (chat + claim checks) |
| Regulatory agent | Evidence packs, deadlines, regulatory mapping | Compliance submits | extend (document RAG) |
| Orchestrator | Routes work, tracks state, escalates | — | exists (workflow engine) |

Shared memory: the model inventory and approved outputs, a single source of truth with a full audit trail.

## Harness

| Component | Purpose | ZiStats |
|---|---|---|
| Sandboxed execution | Versioned environments, fixed seeds, reproducible results | exists |
| Tool registry & permissions | Read-only unless an approval token is given | extend |
| Approval gates | Agents pause for sign-off by named roles | extend (add roles) |
| Audit log | Every action, tool call, input and output, append-only | extend (Langfuse) |
| Evals & guardrails | No number without a tool source; domain sanity rules | exists (claim checks) |
| Cost limits & kill switch | Step budgets per task | new |

Separation of duties: validation agents run in a separate harness from builder agents, with no access to their reasoning.

## Roll-out order

1. Monitoring + documentation agents (low risk, big time saving)
2. Explainer + intake agents (read or draft only)
3. SME co-pilot + validation support
4. Modelling agents (most powerful, most scrutinised)

## Main risks

- Invented numbers in answers or documentation
- Errors compounding between stages
- Rubber-stamp approvals (UI should highlight what changed and what looks unusual)
- Customer data leaving the bank (private deployment, e.g. Azure OpenAI in the bank's tenant, or local models)
