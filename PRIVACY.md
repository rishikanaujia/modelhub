# ModelHub for Jira: privacy policy

Last updated: 10 December 2026

ModelHub for Jira is an Atlassian Forge app built for the Atlassian Codegeist 2026 hackathon. This page explains what data the app handles.

## Where data is stored
All app data is stored in Atlassian's Forge storage, which Atlassian hosts on the same infrastructure as your Jira site. The app has no servers of its own and makes no calls to services outside Atlassian. The developer cannot see your data.

## What the app stores
For each Jira issue where the ModelHub panel or agents are used:
- the roles you assign (model builder, SME, Model Validation, Product Owner), stored as Atlassian account IDs;
- approvals and change requests: account ID, role, time and the reason you type;
- an append-only audit log of those actions;
- acceptance criteria and a suggested priority drafted by the Intake agent, if you confirm saving them;
- a link to any Confluence documentation page the Documentation agent creates.

Model figures shown in the app are illustrative sample data.

## What the app reads
Jira issue summary, description, priority and due date (to draft intake criteria), and the Confluence space you choose (to create a documentation page). Atlassian user names and avatars are displayed using Atlassian's own components; the app does not copy them.

## AI
The three ModelHub agents run inside Atlassian Rovo. Their prompts and actions are part of this app; the language model is provided by Atlassian under Atlassian's terms.

## Retention and deletion
Data stays in Forge storage while the app is installed. Uninstalling the app removes access, and Atlassian deletes Forge app storage according to its Forge data retention policy. Confluence pages created by the app are ordinary pages that you can delete.

## Contact
Questions or requests: open an issue at https://github.com/rishikanaujia/modelhub/issues
