# Codegeist 2026 submission: ModelHub for Jira

Draft. Updated as the build progresses.

## Description
TODO

## Technology statement
- Atlassian Forge app (`forge-app/`), UI Kit `jira:issuePanel` with a resolver function.
- Runtime: nodejs24.x.
- Planned: Forge storage (approval audit log), `rovo:agent` + `rovo:action` (intake, documentation, explainer).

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
