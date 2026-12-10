# Codegeist 2026 submission: ModelHub for Jira

Draft. Updated as the build progresses. Remaining: video URL. Second-site install verified 10 Dec (modelhub-judge-test: link install, panel, agents OK).

## Description
**Tagline:** Model governance for UK banks, inside Jira: agents do the work, named people make the decisions.

**The problem.** UK banks run behavioural models (deposit beta, non-maturity deposit splits, mortgage prepayment) that drive interest-rate risk, capital and pricing. The PRA's SS1/23 expects every model to have a named owner, independent validation and a clear record of who approved what and why. Today that record is spread across email, spreadsheets and slide decks. Requests arrive vague, approvals are hard to evidence, documentation is written by hand after the fact, and stakeholders quote numbers that were never signed off.

**What ModelHub does.** A model request lives in a Jira issue. The ModelHub panel and three Rovo agents take it from request to approved and documented:
- **Intake agent** turns a free-text request into testable acceptance criteria and a suggested priority, regulatory deadlines first. It drafts; the user confirms before anything is saved, and the draft is labelled as AI-written.
- **Approval gates in the issue panel**: model builder, SME, Model Validation and Product Owner. Each stage approves in order, once, with a written reason. Model Validation must be a different person from the builder (separation of duties). Changes requested send the model back to the builder. Every action goes to an append-only audit log.
- **Documentation agent** writes a Confluence model documentation page from the stored record: results, roles, the approval chain and the full audit trail. No figure on the page is written by AI. Unapproved models get a DRAFT page.
- **Explainer agent** answers Treasury, Risk and ALCO questions in plain English, but only after all three approvals, and only with the stored figures. It refuses to invent numbers or run scenario maths it was not given.

**Why it matters.** Governance is evidenced as the work happens, not reconstructed for an audit. AI speeds up the routine writing, while the rules that matter (who may approve, in what order, which numbers can be quoted) are enforced in code, not left to a prompt.

All model figures in the app are illustrative sample data.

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

## Rules that shape the submission (from codegeist2026.devpost.com/rules)
- "The Project must be capable of being successfully installed in a judge's test environment via an installation link" and must "function as depicted in the video". The install link is mandatory; a demo login cannot replace it.
- Instructions must cover "all configuration steps" in a judge's environment.
- Video under 5 minutes, public on YouTube.
- Submission deadline 22 Dec 2026 12:00 PT. Judging 5 Jan to 3 Feb 2027: keep the production version and link working until then.

## Install for judges
- Installation link: copy from the developer console, Distribution page (Sharing with anyone is on). Paste it into the Devpost form.
- The link installs the production version deployed at the time shown on that page. After a new production deploy, check whether the link needs **Generate new link**.
- The site needs Jira **and Confluence** before you open the link; tick **Confluence** in the install dialog. If Confluence is added later, open the link again to connect it.
- After installing: Jira is installed first; then connect Confluence when prompted (needed for the Documentation agent). No special space is needed: the Documentation agent writes to a space with key `MD` if one exists, otherwise to the site's first team space, and says which. You can also name a space key.
- Rovo must be enabled on the site (Atlassian Administration, Rovo settings).
- Judges need **two people** to run the full approval chain: Model Validation must differ from the model builder (separation of duties). Invite a second user (free sites allow this), make them model builder, and use your own account for SME, Validation and Product Owner. The second user only needs to act if Validation requests changes.
- Add the panel on any issue: apps button under the title, then **ModelHub**.
- Privacy policy: https://github.com/rishikanaujia/modelhub/blob/main/PRIVACY.md. Support: https://github.com/rishikanaujia/modelhub/issues

## Install steps (developer)
```
cd forge-app
npm install
forge deploy -e development
forge install -e development --site <your-site>.atlassian.net --product jira
forge install -e development --site <your-site>.atlassian.net --product confluence
```
- The app declares Jira as required and Confluence as optional (`app.compatibility` in the manifest). Install into Jira first, then connect Confluence with the second command. It is one installation, so each Rovo agent appears once.
- Optional: create a Confluence space with key `MD` (Model Documentation). Without it, pages go to the first team space.
- Rovo must be enabled on the site.
- Open any Jira issue, then use the apps button under the title and choose **ModelHub** to add the panel.
- In Rovo chat, pick **ModelHub Intake**, **ModelHub Documentation** or **ModelHub Explainer**.

## Demo video script
Target 4:30, hard limit 5:00. Record at 1440x900, browser zoom 100%, Rovo panel docked right. Use a fresh issue. Two browser windows: main user (SME, Validation, PO) and an incognito window for the model builder.

| Time | Screen | Say (short) |
|---|---|---|
| 0:00-0:25 | Title card, then Jira board | "UK banks must show who built, validated and approved every model (PRA SS1/23). Today that lives in email and spreadsheets. ModelHub puts it in Jira, with Rovo agents doing the routine work." |
| 0:25-1:05 | New issue "Deposit beta for retail savings" (description mentions ICAAP deadline). Rovo, then ModelHub Intake, then the starter prompt | "Intake drafts testable acceptance criteria and a priority. Regulatory deadline first, so it suggests High. It asks before saving." Confirm, show the Rovo confirm card. |
| 1:05-1:30 | ModelHub panel: AI draft card, "Next: assign roles" | "The draft is labelled AI. Now we name the people." |
| 1:30-1:55 | Roles form: try builder = validator, then error; then set valid roles | "Separation of duties is enforced server-side: the validator can't be the builder." |
| 1:55-2:40 | SME approves with reason; Validation requests changes; incognito builder resubmits; Validation approves | "Each stage in order, once, with a reason. Changes go back to the builder." |
| 2:40-2:55 | PO accepts; status Accepted; audit log | "Every step is in an append-only audit log." |
| 2:55-3:30 | Rovo, ModelHub Documentation, "Create the model documentation page" and confirm; open Confluence page | "The page is built from stored data: results, roles, approval chain, audit trail. No AI-written numbers." |
| 3:30-4:15 | Rovo, ModelHub Explainer: "Which product has the highest deposit beta?" then "If Bank Rate rises 1%, how much will easy-access rates rise?" | "It quotes approved figures only and refuses scenario maths. On an unapproved model it won't quote anything." (optional: show MH-2 refusal) |
| 4:15-4:30 | Panel overview, closing card | "Agents do the work. Named people make the decisions. ModelHub for Jira." |

Before recording: rename the second user to "Model Builder (test)", close the Quickstart and "Try Rovo on your phone" prompts, and prepare the issue text so you can paste it.
