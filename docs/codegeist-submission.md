# Codegeist 2026 submission: ModelHub for Jira

Draft. Updated as the build progresses.

## Description
TODO

## Technology statement
- Atlassian Forge app (`forge-app/`), UI Kit `jira:issuePanel` with a resolver function. Runtime: nodejs24.x.
- Approval gates (SME -> Model Validation -> Product Owner) enforced server-side in resolvers:
  - Who is acting and on which issue come only from Forge's resolver context, never from the browser.
  - Roles are assigned per issue (Jira edit permission checked with `authorize()`), and locked after the first approval.
  - Separation of duties: Model Validation must differ from the model builder, checked at assignment and at approval.
  - Each stage is approved once: approvals are written to Forge KVS with `keyPolicy: FAIL_IF_EXISTS`.
  - Every action needs a reason and goes to an append-only audit log (one KVS key per event, never updated or deleted).
- Rules live in `src/governance.js` (pure functions, unit-tested with `node --test`).
- Scopes: `storage:app`, `read:jira-work`.
- Planned: `rovo:agent` + `rovo:action` (intake, documentation, explainer).

## Install steps (developer)
```
cd forge-app
npm install
forge deploy -e development
forge install -e development --site <your-site>.atlassian.net --product jira
```
Open any Jira issue; the **ModelHub** panel appears under the issue's apps.

## Demo video script
TODO
