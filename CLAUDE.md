# ModelHub: instructions for Claude Code

## What this repo is
ModelHub is a model-lifecycle platform for UK retail banking (deposit and mortgage behavioural models: NMD core/volatile split, deposit beta, runoff, prepayment). Agents do the work; humans make the decisions (PRA SS1/23 needs named accountability and independent validation).

Planning material is already here: `README.md`, `docs/` (platform overview, agent fleet, ZiStats reuse, market research, product portfolio), `data/` (role tables), `design/screens/` (UI mockups in Design Component format, reference only).

The existing engine is ZiStats at `../zistats_new` (FastAPI + Celery, agent workflow engine with approval points, sandboxed code execution, Langfuse tracing, claim checks). Reuse ideas from it; do not modify it from this repo.

## Current goal: Atlassian Codegeist 2026 entry
- Rules: https://codegeist2026.devpost.com/rules
- Deadline: 22 December 2026, 12:00 pm Pacific (= 23 Dec, 01:30 am IST). Aim to finish by 20 Dec.
- Must be a Forge app integrating Jira / Confluence / Rovo, with a Forge manifest and at least one Forge module, built during the submission period.
- Category: Apps for Specialized Industries. Also aim for the Best Agents bonus (rovo:agent, rovo:action).
- Submission needs: public YouTube demo under 5 minutes, install link judges can use, setup instructions, description, technology statement.
- Judged equally on: technical implementation, design, potential impact, innovation, presentation.
- Developer site: https://rishi-modelhub.atlassian.net (Jira + Confluence + JSM).
- GitHub: https://github.com/rishikanaujia/modelhub (private for now).

## What to build: "ModelHub for Jira" (Forge app in `forge-app/`)
1. **Model request in Jira**: a Model Request issue (or a label/issue type on a project) for asks like "Deposit beta for savings".
2. **Issue panel** (`jira:issuePanel`, UI Kit): model status, owner, version, validation state, approval chain SME -> Model Validation -> PO, with Approve / Request changes buttons per role.
3. **Approval gates**: each approval recorded with user, role, time and reason in Forge storage (append-only audit list per issue). A role cannot approve twice; validator must differ from builder (separation of duties).
4. **Rovo agents** (`rovo:agent` + `rovo:action`):
   - Intake agent: turns a request description into acceptance criteria and a suggested priority (regulatory deadline first).
   - Documentation agent: drafts a model documentation page into Confluence from the issue's model data.
   - Explainer agent: answers questions using only approved figures stored on the issue; every number must come from stored data, never invented.
5. **Sample data**: illustrative deposit-beta results (easy-access 0.42, notice 0.61, ISA 0.55, current accounts 0.12). Label as sample data everywhere.
6. Stretch only if time allows: call the ZiStats backend for a real model run.

Keep scope small enough to demo end to end in under 5 minutes: request -> intake agent -> panel -> SME and Validation approvals -> PO accepts -> documentation agent writes Confluence page -> explainer answers a question.

## Working rules
- Node 24 (app runtime is nodejs24.x), Forge CLI (`npm install -g @forge/cli`). Commands: `forge create`, `forge deploy`, `forge install` (site: rishi-modelhub.atlassian.net), `forge tunnel` for live dev, `forge lint` before deploy.
- Never commit secrets: Forge credentials, API tokens, `.env` files. Rishi runs `forge login` himself.
- Ask Rishi before: deploying to production environment, changing repo visibility, publishing to Marketplace, or anything that spends money.
- Commit small, working steps with clear messages; push to `origin main`.
- Keep `docs/codegeist-submission.md` updated with: description, technology statement, install steps, demo video script.
