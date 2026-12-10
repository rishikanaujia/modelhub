# Product portfolio

Seven sellable products plus a shared core, in three business units, each with its own buyer, budget and sales team. Agents are an add-on across all products; Delivery is a partner edition.

| Business unit | Products | Buyer |
|---|---|---|
| Risk & Governance | Govern, Monitor, Regulatory | CRO, Head of Model Risk, Compliance |
| Treasury & Balance Sheet | Deposits, Mortgages, Treasury Insights | Group Treasurer, Head of ALM, CFO |
| Customer & Growth | Customer | Head of Retail Products, CMO |
| Add-on | Agents | CIO, Chief Data / AI Officer |
| Partner channel | Delivery | Consulting / IT-services firms |

## Shared core (in every product, not sold alone)

- Data connectors (SQL, Snowflake, PySpark/Hive, files)
- Sandboxed code execution
- Single sign-on and role-based access (PO, SME, Validation, Stakeholder)
- Approval gates and append-only audit trail
- AI model gateway (Azure OpenAI, private or local models)
- Model inventory, the shared source of truth

---

## Business unit 1: Risk & Governance

### 1. ModelHub Govern: model risk management
Pitch: "Get SS1/23-ready and move model risk off Excel."
- Model inventory with tiering, ownership and lifecycle status
- Validation workflow: submit, review, findings, sign-off
- Findings and remediation tracker
- Version comparison and change log
- Annual attestation and board reporting
- Audit-ready evidence packs

Competes with: SAS MRM, ValidMind, Yields.io, Mitratech.

### 2. ModelHub Monitor: model monitoring
Pitch: "Know a model is drifting before the regulator does."
- Drift checks (PSI) on inputs and outputs
- Scheduled back-testing against tolerances
- Data-quality and data-feed freshness checks
- Alerts that become issues automatically
- Recalibration requests linked to the backlog

Competes with: ModelOp, general MLOps tools.

### 3. ModelHub Regulatory: regulatory readiness
Pitch: "Every regulatory number, traced to the model behind it."
- IRRBB: 6 rate-shock scenarios, EVE and NII, outlier test
- IFRS 9: credit losses by stage, overlays with approvers, scenario weights
- Basel: LCR, NSFR, capital ratios against limits and buffers
- Regulatory calendar (IRRBB return, ICAAP, ILAAP, IFRS 9 year-end)
- Evidence-pack builder and regulatory change log

Competes with: modules inside SAS, Moody's, Wolters Kluwer.

---

## Business unit 2: Treasury & Balance Sheet

### 4. ModelHub Deposits: deposit behaviour analytics
Pitch: "Model how your deposits really behave when rates move."
- Core vs volatile split for non-maturity deposits
- Deposit beta by product, segment and rate cycle
- Runoff and attrition curves (survival models)
- Migration between products
- Balance forecasting

Competes with: Curinos (US-focused), consultancy deposit studies, ALM vendor modules.

### 5. ModelHub Mortgages: mortgage behaviour analytics
Pitch: "Predict prepayment and retention at every fixed-term end."
- Prepayment model (base rate, rate incentive, burnout)
- End-of-fixed-term retention and product-switch prediction
- Maturity cohort tracking
- Segment checks (2-year, 5-year, buy-to-let, tracker)
- Feeds hedging and IFRS 9

Competes with: ALM vendor modules, in-house models.

### 6. ModelHub Treasury Insights: scenarios and ALCO
Pitch: "Answer 'what if rates rise 1%?' in seconds, not weeks."
- What-if scenario tool (rate shocks, competitor response)
- Stress-scenario builder (rate spike, deposit run, house-price fall)
- Executive dashboard and ALCO pack export
- Plain-English questions with answers traced to their sources
- Works on top of the bank's existing ALM engine (FIS, Oracle, Moody's)

Competes with: dashboards inside ALM suites, Excel / Power BI work.

---

## Business unit 3: Customer & Growth

### 7. ModelHub Customer: customer behaviour models
Pitch: "Keep your best customers and grow balances."
- Churn and attrition risk scoring
- Cross-sell propensity
- Segmentation and customer lifetime value
- Retention campaign targeting

Competes with: Personetics, BlastPoint, FinMain, in-house data science teams.

---

## Add-on: ModelHub Agents
Pitch: "A governed AI workforce for your model lifecycle."
- Intake agent (requests to backlog)
- Documentation agent (drafts model documentation)
- SME co-pilot and validation-support agents
- Explainer agent (stakeholder questions; numbers computed, not guessed)
- Monitoring and regulatory agents
- Agent harness: sandbox, permissions, audit log, number checks, cost limits

Buyer: CIO, Chief Data / AI Officer.

## Partner edition: ModelHub Delivery
For consulting and IT-services firms delivering this work to many banks.
- PO workspace: intake, backlog, acceptance checklist, RACI
- Reusable templates across clients
- A separate space for each client

---

## Go-to-market order

1. **Entry product:** Deposits + Treasury Insights, sold to the Treasurer, with Monitor bundled. Treasurers have budget and a clear problem since the 2023 deposit runs; UK specialist competition is thinner than in model risk; ZiStats' agents and computed answers make the scenario Q&A stand out.
2. **Expand:** Govern and Regulatory (the same models need governing).
3. **Later:** Mortgages, Customer, and the Delivery partner edition.
