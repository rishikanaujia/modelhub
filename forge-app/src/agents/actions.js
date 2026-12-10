// Rovo action handlers. Signature per Forge docs: (payload, context).
// - The issue comes from payload.context.jira (set by Rovo, deterministic). An issueKey
//   input is accepted only as a fallback and is always permission-checked.
// - The user's permissions are checked with authorize(), which uses the invoking user
//   from the Forge runtime, never a value the model supplied.
// - Anything an agent writes is recorded in the issue's audit log.
import api, { authorize, route } from '@forge/api';
import { deriveState } from '../governance';
import { getRecord, saveRecord, getApprovals, appendAudit, listAudit } from '../store';
import { SAMPLE_MODEL } from '../sampleData';
import { adfToText, cleanIntake, approvedFigures, buildDocPage, docTitle, chooseDocSpace } from './content';

export const DEFAULT_DOC_SPACE_KEY = 'MD';

class ActionError extends Error {}

// Rovo turns whatever we return into a reply, so return a clear error object instead of throwing.
const wrap = (fn) => async (payload, context) => {
  try {
    return await fn(payload ?? {}, context ?? {});
  } catch (err) {
    if (err instanceof ActionError) return { ok: false, error: err.message };
    console.error('ModelHub action error', err?.message);
    return { ok: false, error: 'ModelHub could not complete this action. Try again.' };
  }
};

function actorFrom(context) {
  const id = context?.accountId ?? context?.principal?.accountId;
  if (!id) throw new ActionError('Could not identify the signed-in user.');
  return id;
}

/** Resolve the issue: Rovo's context first, then an issue key the user named. */
async function resolveIssue(payload) {
  const ctx = payload?.context?.jira;
  const ref = ctx?.issueId ?? ctx?.issueKey ?? payload?.issueKey;
  if (!ref) {
    throw new ActionError('Open a Jira issue (model request) or tell me its key, for example MH-1.');
  }
  const res = await api.asApp().requestJira(route`/rest/api/3/issue/${String(ref)}?fields=summary,description,priority,duedate`);
  if (!res.ok) throw new ActionError(`Could not find issue ${ref}.`);
  const issue = await res.json();
  return { id: String(issue.id), key: issue.key, fields: issue.fields };
}

async function canBrowse(issueId) {
  try {
    const result = await authorize().onJira([{ permissions: ['BROWSE_PROJECTS'], issues: [issueId] }]);
    const allowed = result.find((r) => r.permission === 'BROWSE_PROJECTS')?.issues ?? [];
    return allowed.map(String).includes(String(issueId));
  } catch (err) {
    console.error('ModelHub permission check failed', err?.message);
    return false;
  }
}

async function canEdit(issueId) {
  try {
    return await authorize().onJiraIssue(issueId).canEdit();
  } catch (err) {
    console.error('ModelHub permission check failed', err?.message);
    return false;
  }
}

async function loadIssueState(issueId) {
  const [record, approvals] = await Promise.all([getRecord(issueId), getApprovals(issueId)]);
  const model = record?.model ?? SAMPLE_MODEL;
  return { record, approvals, model, state: deriveState(record, approvals) };
}

async function siteUrl() {
  const res = await api.asApp().requestJira(route`/rest/api/3/serverInfo`);
  return res.ok ? (await res.json()).baseUrl : null;
}

// ---- Intake agent --------------------------------------------------------------

export const getModelRequest = wrap(async (payload) => {
  const issue = await resolveIssue(payload);
  if (!(await canBrowse(issue.id))) throw new ActionError(`You do not have access to ${issue.key}.`);
  const { record, approvals, state } = await loadIssueState(issue.id);
  return {
    ok: true,
    issueKey: issue.key,
    summary: issue.fields?.summary ?? '',
    description: adfToText(issue.fields?.description).trim().slice(0, 8000),
    dueDate: issue.fields?.duedate ?? null,
    currentPriority: issue.fields?.priority?.name ?? null,
    status: state.label,
    reviewStarted: Object.keys(approvals).length > 0,
    existingIntake: record?.intake ?? null,
  };
});

export const saveIntake = wrap(async (payload, context) => {
  const accountId = actorFrom(context);
  const issue = await resolveIssue(payload);
  if (!(await canEdit(issue.id))) throw new ActionError(`You need edit permission on ${issue.key} to save the intake.`);
  const { record, approvals } = await loadIssueState(issue.id);
  if (Object.keys(approvals).length > 0) {
    throw new ActionError('Acceptance criteria are locked once review has started.');
  }
  let intake;
  try {
    intake = cleanIntake(payload);
  } catch (err) {
    throw new ActionError(err.message);
  }
  const saved = { ...intake, draftedBy: accountId, at: new Date().toISOString(), source: 'Intake agent (AI draft)' };
  await saveRecord(issue.id, { ...(record ?? {}), model: record?.model ?? SAMPLE_MODEL, intake: saved });
  await appendAudit(issue.id, {
    action: 'INTAKE_DRAFTED',
    accountId,
    role: 'via Intake agent',
    reason: `Suggested priority ${saved.suggestedPriority}; ${saved.acceptanceCriteria.length} acceptance criteria`,
  });
  return {
    ok: true,
    issueKey: issue.key,
    saved,
    next: 'Saved as an AI draft on the issue. The Product Owner confirms it; the ModelHub panel shows it.',
  };
});

// ---- Documentation agent -------------------------------------------------------

async function pickSpace(requestedKey) {
  const res = await api.asApp().requestConfluence(route`/wiki/api/v2/spaces?status=current&limit=100`);
  if (!res.ok) throw new ActionError(`Could not list Confluence spaces (HTTP ${res.status}). Is the app connected to Confluence?`);
  const spaces = (await res.json()).results ?? [];
  const choice = chooseDocSpace({ requestedKey, defaultKey: DEFAULT_DOC_SPACE_KEY, spaces });
  if (choice.error) throw new ActionError(choice.error);
  return choice;
}

async function createPage(spaceId, title, value) {
  return api.asApp().requestConfluence(route`/wiki/api/v2/pages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ spaceId, status: 'current', title, body: { representation: 'storage', value } }),
  });
}

export const createModelDoc = wrap(async (payload, context) => {
  const accountId = actorFrom(context);
  const issue = await resolveIssue(payload);
  if (!(await canBrowse(issue.id))) throw new ActionError(`You do not have access to ${issue.key}.`);
  const requestedKey = payload.spaceKey ? String(payload.spaceKey).trim().toUpperCase() : null;
  if (requestedKey && !/^~?[A-Z0-9]{1,255}$/.test(requestedKey)) throw new ActionError('Space key should be letters and numbers only.');

  const { record, approvals, model, state } = await loadIssueState(issue.id);
  const audit = await listAudit(issue.id);
  const base = await siteUrl();
  const accepted = state.status === 'ACCEPTED';
  const value = buildDocPage({
    issueKey: issue.key,
    issueUrl: base ? `${base}/browse/${issue.key}` : null,
    record,
    approvals,
    audit,
    state,
    model,
    generatedAt: new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC',
  });

  const { space, note } = await pickSpace(requestedKey);
  const spaceId = space.id;
  const spaceKey = space.key;
  let title = docTitle({ issueKey: issue.key, model, accepted });
  let res = await createPage(spaceId, title, value);
  if (res.status === 400 || res.status === 409) {
    // Most likely a page with this title already exists: keep history, add a timestamp.
    title = `${title} (${new Date().toISOString().slice(0, 16).replace('T', ' ')})`;
    res = await createPage(spaceId, title, value);
  }
  if (!res.ok) {
    console.error('ModelHub Confluence create failed', res.status);
    throw new ActionError(`Confluence did not accept the page (HTTP ${res.status}).`);
  }
  const page = await res.json();
  const url = page._links?.base && page._links?.webui ? `${page._links.base}${page._links.webui}` : null;

  const fresh = await getRecord(issue.id);
  await saveRecord(issue.id, {
    ...(fresh ?? {}),
    model: fresh?.model ?? SAMPLE_MODEL,
    documentation: { pageId: page.id, title, url, spaceKey, at: new Date().toISOString(), by: accountId },
  });
  await appendAudit(issue.id, { action: 'DOC_CREATED', accountId, role: 'via Documentation agent', reason: `Confluence page: ${title}` });

  return { ok: true, issueKey: issue.key, title, url, space: `${space.name} (${spaceKey})`, note, draft: !accepted, status: state.label };
});

// ---- Explainer agent -----------------------------------------------------------

export const getApprovedFiguresAction = wrap(async (payload) => {
  const issue = await resolveIssue(payload);
  if (!(await canBrowse(issue.id))) throw new ActionError(`You do not have access to ${issue.key}.`);
  const { record, approvals, model, state } = await loadIssueState(issue.id);
  return { ok: true, ...approvedFigures({ issueKey: issue.key, record, approvals, state, model }) };
});
