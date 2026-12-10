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
- Three Rovo agents (`rovo:agent`) with four actions (`action` modules), prompts in `forge-app/prompts/`:
  - **Intake**: reads the request (`get-model-request`), drafts testable acceptance criteria and a priority (regulatory deadline first), shows the draft, and saves it only after the user confirms (`save-intake`). Saved as an "AI draft" and locked once review starts.
  - **Documentation**: `create-model-doc` builds a Confluence page (v2 pages API) directly from stored data: model, results, roles as @mentions, approval chain, full audit trail. No AI-written figures. The page is marked DRAFT unless the model is accepted, and a sample-data banner is shown.
  - **Explainer**: `get-approved-figures` returns figures only after SME, Validation and PO have all approved. Before that it returns status only, so the agent has no numbers to quote. After approval the agent quotes the stored values exactly and refuses to compute new ones (averages, rate-scenario pass-through).
  - Every action takes the issue from Rovo context and checks the calling user's own Jira permission (`authorize()`: browse for reads, edit for writes). Agent writes go to the same append-only audit log.
- Panel shows the intake draft and a link to the documentation page.
- Multi-product app: Jira required, Confluence optional (one installation; the Documentation agent writes to Confluence through it).
- Scopes: `storage:app`, `read:jira-work`, `read:space:confluence`, `write:page:confluence`.
- Tests: 17 unit tests (`npm test`) over governance rules and the agent content builders.

## Install steps (developer)
```
cd forge-app
npm install
forge deploy -e development
forge install -e development --site <your-site>.atlassian.net --product jira
forge install -e development --site <your-site>.atlassian.net --product confluence
```
- The app declares Jira as required and Confluence as optional (`app.compatibility` in the manifest). Install into Jira first, then connect Confluence with the second command. It is one installation, so each Rovo agent appears once.
- Create a Confluence space with key `MD` (Model Documentation), or tell the Documentation agent which space key to use.
- Rovo must be enabled on the site.
- Open any Jira issue, then use the apps button under the title and choose **ModelHub** to add the panel.
- In Rovo chat, pick **ModelHub Intake**, **ModelHub Documentation** or **ModelHub Explainer**.

## Demo video script
TODO
