# What ZiStats already provides

Source: `../zistats_new` (backend/app). ZiStats is the engine; ModelHub adds a banking pack on top.

## Reuse directly

| ModelHub need | ZiStats component |
|---|---|
| Orchestrator + agent fleet | `agents/workflow.py`, `workflow_engine.py`, `workflow_planner.py`: graph of steps, parallel runs, retries, versioned workflows, visual designer |
| Human approval gates | Approval points before costly or direction-setting steps (`docs/AGENTIC_AI.md`) |
| Data agent | Data, Data Quality and Database agents; Postgres/MySQL/Snowflake/REST connectors; `text_to_sql.py` with evals |
| Modelling agents | ML agent + `ml_engine.py` (scikit-learn, XGBoost, LightGBM, CatBoost, tuning, experiment tracking); Feature Engineering and Pipeline agents |
| Validation support | Hypothesis agent (14 tests with effect sizes), Explainability agent |
| Documentation agent | Insight agent (run report) |
| Sandboxed execution | `services/sandbox_runner.py`: throwaway, network-isolated Docker container |
| Audit log | Langfuse tracing (self-hosted), activity feed, `workflow_events.py`, `persistence.py` |
| No number without a tool source | `services/checks/claims.py`: AI names cells and formula, code computes the verdict |
| Regulatory agent | `services/rag/*` (PDF parsing, tables, statements), `services/checks/totals.py` |
| Shared source of truth | `services/findings.py` (shared findings reused across runs) |
| PO change control | `services/workflow_proposals.py`: AI drafts, before/after diff, accept |
| Private deployment | LiteLLM first, Ollama fallback (`services/llm/*`) |
| Monitoring schedule | Celery Beat (`refresh_schedule.py`), notifications |
| Agents asking each other | `agents/consult.py` |

## To build (the banking pack)

1. Survival and hazard models (`lifelines`), balance forecasting, deposit-beta regression (`statsmodels`).
2. Model-risk register: models as governed records with tier, owner, version, validation status, findings, review dates.
3. Role-based approvals (PO, SME, Model Validation) with separation of duties.
4. Isolated validation runs (no `consult` access to builder reasoning).
5. Drift monitoring (PSI), scheduled back-tests against tolerances, alerts that become issues.
6. Append-only, tamper-evident audit trail linked to each model.
7. PySpark / Hive connectors for bank-scale data.
8. Domain rules and regulatory content: beta in [0, 1], prepayment spike at fixed-term end, IRRBB shock scenarios, IFRS 9 staging.
