# Devpost form: ready to paste

Field names follow the standard Devpost submission form plus the Codegeist questions. Check each field's character limit on the form; the short versions are marked.

---

## Project name
ModelHub for Jira

## Elevator pitch (max 200 characters)
Model governance for UK banks inside Jira: Rovo agents draft, document and explain; named people approve in order, with separation of duties and an append-only audit trail.

## Category
Apps for Specialized Industries (also entering: Best Agents bonus)

---

## About the project (Markdown)

### Inspiration
UK banks run behavioural models (deposit beta, non-maturity deposit splits, mortgage prepayment) that drive interest-rate risk, capital and pricing decisions. The PRA's SS1/23 expects every model to have a named owner, independent validation and clear evidence of who approved what and why. In practice that evidence is spread across email, spreadsheets and slide decks. Requests arrive vague, approvals are hard to prove, documentation is written by hand after the fact, and stakeholders quote numbers that were never signed off.

### What it does
A model request lives in a Jira issue. The ModelHub panel and three Rovo agents take it from request to approved and documented:

- **Intake agent**: reads the request and drafts testable acceptance criteria and a suggested priority, regulatory deadlines first. It shows the draft and saves it only after the user confirms. The saved draft is labelled as AI-written and locks once review starts.
- **Approval gates (issue panel)**: model builder, SME, Model Validation and Product Owner. Stages approve in order, once each, with a written reason. Model Validation must be a different person from the builder (separation of duties). "Request changes" sends the model back to the builder. Every action goes to an append-only audit log shown in the panel.
- **Documentation agent**: writes a Confluence model documentation page from the stored record: results, roles as @mentions, approval chain and full audit trail. No figure on the page is written by AI. Unapproved models get a page marked DRAFT.
- **Explainer agent**: answers Treasury, Risk and ALCO questions in plain English, but only after all three approvals, and only with the stored figures. Before approval it has no numbers to quote. After approval it quotes values exactly and refuses to compute new ones, such as averages or "what if Bank Rate rises 1%".

All model figures in the app are illustrative sample data, and the app labels them that way everywhere.

### How we built it
- **Forge app**, runtime Node.js 24, with a UI Kit `jira:issuePanel` and resolver functions.
- **Rules in code, not in prompts.** Approval order, one approval per stage, separation of duties and role locking are enforced server-side in a small pure module (`governance.js`), covered by unit tests. Who is acting and on which issue come only from Forge's resolver context, never from the browser.
- **Forge storage (KVS)**: approvals are written with `keyPolicy: FAIL_IF_EXISTS`, so a stage cannot be approved twice even under concurrent clicks. The audit log uses one key per event and is never updated or deleted.
- **Rovo**: three `rovo:agent` modules and four `action` modules (get request, save intake, create documentation page, get approved figures). Each action takes the issue from Rovo's context and checks the calling user's own Jira permission with `authorize()`: browse for reads, edit for writes.
- **Confluence**: pages are created with the v2 pages API from Confluence storage format built in code. The app is a multi-product Forge app (Jira required, Confluence optional), so one installation covers both products.
- 18 unit tests run with `node --test`.

### Challenges we ran into
- **Keeping AI away from the numbers.** The first Explainer happily turned "beta 0.42" into "a 1% rise means +0.42%". We fixed this at the source: the action returns figures only after approval and includes explicit answer rules, and the prompt forbids any number not in the result. Retested live.
- **Duplicate agents.** Installing separately in Jira and Confluence made every agent appear twice in Rovo. Installing only in Jira broke Confluence writes (403). Declaring Jira as required and Confluence as optional gave one installation and one copy of each agent.
- **Working on any judge's site.** We tested the install link on a second, fresh site. That surfaced two issues: Confluence must be on the site (now in the setup steps), and the docs space didn't exist (the agent now falls back to the site's first team space and says which).
- **UI Kit details**, such as a controlled text area dropping keystrokes, solved with an uncontrolled field that resets on submit.

### Accomplishments that we're proud of
- Governance that can't be talked around: an agent can draft, document and explain, but it cannot approve, skip a stage or invent a figure.
- An audit trail that builds itself as the work happens.
- Tested end to end on a second site installed through the same link judges will use.

### What we learned
- Put guardrails in the data the agent receives, not only in its prompt.
- Rovo actions plus Forge's permission checks make it straightforward to keep humans in charge of decisions.

### What's next for ModelHub for Jira
- Connect to a real model engine to run models and attach validation evidence.
- Monitoring: alert the owner when a model's inputs drift and open a revalidation request.
- More model types (non-maturity deposit split, mortgage prepayment) and a model inventory view across issues.

---

## Built with
forge, rovo, jira, confluence, javascript, react, forge-ui-kit, forge-kvs, node.js

## Try it out / links
- Source code: https://github.com/rishikanaujia/modelhub
- Privacy policy: https://github.com/rishikanaujia/modelhub/blob/main/PRIVACY.md

## Video demo link
<paste YouTube URL: public, under 5 minutes>

---

## Installation link (Codegeist field)
<paste from developer console: Distribution, Installation link, copy icon. Do not commit this link to the repo.>

## Testing instructions (Codegeist field)
1. **Site requirements:** Jira and Confluence on the same Atlassian Cloud site, with Rovo enabled (Atlassian Administration, then Rovo settings).
2. **Install:** open the installation link, choose your site, **tick Confluence**, then click Install. If Confluence is added later, open the link again and tick Confluence to connect it.
3. **Two people:** Model Validation must be a different person from the model builder. Invite one more user to the site, and make them the model builder. Your own account can be SME, Model Validation and Product Owner. The second user only needs to act if Validation requests changes.
4. **Create a request:** a new Task, for example "Deposit beta for retail savings", with a description that mentions a regulatory deadline (for example "feeds the ICAAP submission due 31 March 2027").
5. **Intake agent:** open Rovo chat on the issue, choose **ModelHub Intake** and use "Draft acceptance criteria and a priority for this model request". Confirm to save.
6. **Panel:** on the issue, click the apps button under the title and choose **ModelHub**. You'll see the AI draft and "Next: assign roles". Assign the four roles. Try making the builder the validator to see separation of duties enforced.
7. **Approvals:** approve as SME, then Model Validation, then Product Owner, each with a reason. Optionally, request changes as Validation and resubmit as the builder. Watch the audit log.
8. **Documentation agent:** in Rovo choose **ModelHub Documentation** and ask it to create the page. It writes to a space with key `MD` if present, otherwise to your first team space, and says which.
9. **Explainer agent:** choose **ModelHub Explainer** and ask "Which product has the highest deposit beta?", then "If Bank Rate rises 1%, how much will easy-access rates rise?". It quotes approved figures and declines the scenario calculation. On an issue that isn't approved, it declines to quote any figure.

All figures are illustrative sample data.

## How the project meets the technology requirement (Codegeist field)
ModelHub is built entirely on Atlassian Forge (runtime nodejs24.x) and integrates Jira, Confluence and Rovo:
- **Jira:** a UI Kit `jira:issuePanel` with resolver functions; reads issue data with `read:jira-work`.
- **Rovo:** three `rovo:agent` modules (Intake, Documentation, Explainer) backed by four Forge `action` modules.
- **Confluence:** the Documentation action creates pages through the Confluence v2 API (`read:space:confluence`, `write:page:confluence`).
- **Forge storage:** app storage holds roles, approvals and the append-only audit log (`storage:app`).

It is a multi-product Forge app (Jira required, Confluence optional), distributed by installation link. All code was written during the submission period.
