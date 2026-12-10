# Platform overview

Context: a Data Scientist role (BFSI, UK mortgages, treasury and deposits) building behavioural and risk models for a UK bank's Treasury, ALM, Risk and Product teams.

## What gets built

| Deliverable | Area | Main techniques | Main users |
|---|---|---|---|
| NMD core / volatile split | Deposits | Time-series analysis, statistical decomposition | Treasury / ALM |
| Deposit runoff / attrition curves | Deposits | Survival analysis, hazard models | Treasury / ALM, Liquidity Risk |
| Deposit beta estimation | Deposits | Regression, time-series models on rate history | Treasury / ALM, FTP |
| Deposit migration model | Deposits | Transition / multinomial models | Treasury, Product |
| Balance forecasting | Deposits | Time-series forecasting | Treasury, Finance |
| Mortgage prepayment model | Mortgages | Survival / hazard models, gradient boosting | Treasury / ALM, Risk |
| End-of-fixed-term retention | Mortgages | Classification (XGBoost, LightGBM) | Mortgages product team |
| Credit-risk inputs | Risk | PD / LGD models for IFRS 9 | Credit Risk, Finance |
| Churn, cross-sell, segmentation, CLV | Customer | Classification, clustering | Product, Marketing |
| Pipelines, monitoring, documentation, dashboards | Platform | PySpark, SQL, MLOps, Power BI / Tableau | All |
| GenAI tools | Productivity | LLMs, LangChain, Azure OpenAI | Data scientists, business users |

## Roles

**Product Owner** decides what gets built and in what order: owns the backlog, sets priorities (regulatory deadlines first), defines "done", manages expectations, accepts deliverables, reports progress. Does not build models or make technical choices.

**Stakeholders**

| Stakeholder | Role type | Needs | Role |
|---|---|---|---|
| Treasury / ALM | Main user | Runoff curves, deposit beta, behavioural maturity | Hedging, liquidity, FTP |
| Risk (Market, Liquidity, Credit) | User | Stress results, IRRBB numbers, IFRS 9 inputs | Limits and regulatory reports |
| Model Risk / Validation | Gatekeeper | Documentation, testing evidence | Nothing goes live without sign-off |
| Product / Mortgages / Savings | User | Churn, retention, pricing insight | Pricing and retention campaigns |
| Finance | User | NII forecasts, balance sheet projections | Budgeting and planning |
| Engineering / Data / IT | Enabler | Data requirements, deployment specs | Pipelines, platforms, production |
| Compliance / PRA | Indirect | Models meeting IRRBB, Basel, IFRS 9 | Rules shape model design |
| CFO, Treasurer, ALCO | Sponsor | Summaries and decisions | Fund the work and act on results |

**SMEs** (typically 3–4 for full scope, about 1 per 3–5 modellers): Treasury/ALM/IRRBB, UK mortgages, credit risk and regulation, retail banking/customer. They frame problems, explain data, sense-check results, shape regulatory compliance and translate for stakeholders.

## Workflow

1. Stakeholders raise a need.
2. PO turns it into a prioritised backlog item with acceptance criteria.
3. SMEs shape the approach.
4. Data scientists build the model.
5. Model Validation reviews it independently.
6. PO accepts; it goes to production.
7. ALCO and leadership act on the results.

Full RACI: `../data/raci.csv`.

## UI screens (see `../design/`)

| Group | Screens |
|---|---|
| Shared | Model inventory; Model detail (overview, results, discussion, approvals, audit trail) |
| Product Owner | Backlog & progress; Request intake & acceptance checklist |
| Stakeholders | Results dashboard with plain-English Q&A; Scenario & what-if (interactive) |
| SMEs | Review & sign-off with assumption overrides; Stress scenario builder (interactive) |
| Data science | Model monitoring: drift, back-tests, data quality, actions |
| Risk & Compliance | Regulatory & compliance: IRRBB, IFRS 9, Basel, SS1/23 tabs, calendar, findings |

Must-haves for a first version: model inventory, stakeholder dashboard with scenario tool, SME review and sign-off, audit trail.
Later: version comparison, notifications inbox, documentation generator, role switcher, mobile executive summary, admin and access control.
