import Resolver from '@forge/resolver';
import { authorize } from '@forge/api';
import {
  STAGES,
  ROLE_LABELS,
  RuleError,
  validateRoles,
  validateReason,
  deriveState,
  checkCanApprove,
  checkCanReview,
  checkCanResubmit,
  checkCanAssignRoles,
  viewerActions,
} from '../governance';
import {
  AlreadyExistsError,
  getRecord,
  saveRecord,
  getApprovals,
  createApproval,
  appendAudit,
  listAudit,
} from '../store';
import { SAMPLE_MODEL } from '../sampleData';

const resolver = new Resolver();

// The issue and the user come from Forge's resolver context, which Forge guarantees
// is safe to use for authorization. Never take them from the payload.
function issueFrom(context) {
  const issue = context?.extension?.issue;
  if (!issue?.id) throw new RuleError('NO_ISSUE', 'This panel must be opened on a Jira issue.');
  return { id: String(issue.id), key: issue.key };
}

function accountFrom(context) {
  if (!context?.accountId) throw new RuleError('NO_USER', 'You must be signed in.');
  return context.accountId;
}

// Wrap a handler so rule failures come back as { ok: false, error } for the UI.
function action(fn) {
  return async (req) => {
    try {
      return { ok: true, ...(await fn(req)) };
    } catch (err) {
      if (err instanceof RuleError) return { ok: false, code: err.code, error: err.message };
      console.error('ModelHub resolver error', err?.message);
      return { ok: false, code: 'INTERNAL', error: 'Something went wrong. Try again.' };
    }
  };
}

async function loadState(issueId) {
  const [record, approvals] = await Promise.all([getRecord(issueId), getApprovals(issueId)]);
  return { record, approvals };
}

async function view(issue, accountId) {
  const [{ record, approvals }, events] = await Promise.all([loadState(issue.id), listAudit(issue.id)]);
  return {
    issueKey: issue.key,
    accountId,
    model: record?.model ?? SAMPLE_MODEL,
    roles: record?.roles ?? null,
    changesRequested: record?.changesRequested ?? null,
    intake: record?.intake ?? null,
    documentation: record?.documentation ?? null,
    stages: STAGES.map((s) => ({ ...s, approval: approvals[s.key] ?? null })),
    roleLabels: ROLE_LABELS,
    state: deriveState(record, approvals),
    viewer: viewerActions({ record, approvals, accountId }),
    audit: events.map(({ key, ...e }) => ({ id: key, ...e })),
  };
}

resolver.define(
  'getModel',
  action(async ({ context }) => view(issueFrom(context), accountFrom(context)))
);

resolver.define(
  'assignRoles',
  action(async ({ payload, context }) => {
    const issue = issueFrom(context);
    const accountId = accountFrom(context);
    if (!(await authorize().onJiraIssue(issue.id).canEdit())) {
      throw new RuleError('FORBIDDEN', 'You need edit permission on this issue to assign roles.');
    }
    const { record, approvals } = await loadState(issue.id);
    checkCanAssignRoles(approvals);
    const roles = validateRoles(payload?.roles);
    await saveRecord(issue.id, {
      ...(record ?? {}),
      model: record?.model ?? SAMPLE_MODEL,
      roles,
      changesRequested: null,
    });
    await appendAudit(issue.id, { action: 'ROLES_ASSIGNED', accountId, roles });
    return view(issue, accountId);
  })
);

resolver.define(
  'approve',
  action(async ({ payload, context }) => {
    const issue = issueFrom(context);
    const accountId = accountFrom(context);
    const stageKey = payload?.stage;
    const reason = validateReason(payload?.reason);
    const { record, approvals } = await loadState(issue.id);
    checkCanApprove({ record, approvals, stageKey, accountId });
    const at = new Date().toISOString();
    try {
      await createApproval(issue.id, stageKey, { stage: stageKey, accountId, reason, at });
    } catch (err) {
      if (err instanceof AlreadyExistsError) {
        throw new RuleError('ALREADY_APPROVED', 'This stage has already been approved.');
      }
      throw err;
    }
    await appendAudit(issue.id, { action: 'APPROVED', stage: stageKey, accountId, role: ROLE_LABELS[stageKey], reason });
    return view(issue, accountId);
  })
);

resolver.define(
  'requestChanges',
  action(async ({ payload, context }) => {
    const issue = issueFrom(context);
    const accountId = accountFrom(context);
    const stageKey = payload?.stage;
    const reason = validateReason(payload?.reason);
    const { record, approvals } = await loadState(issue.id);
    const state = checkCanReview({ record, approvals, stageKey, accountId });
    if (state.changesRequested) {
      throw new RuleError('CHANGES_OUTSTANDING', 'Changes have already been requested.');
    }
    await saveRecord(issue.id, { ...record, changesRequested: { stage: stageKey, by: accountId, reason, at: new Date().toISOString() } });
    await appendAudit(issue.id, { action: 'CHANGES_REQUESTED', stage: stageKey, accountId, role: ROLE_LABELS[stageKey], reason });
    return view(issue, accountId);
  })
);

resolver.define(
  'resubmit',
  action(async ({ payload, context }) => {
    const issue = issueFrom(context);
    const accountId = accountFrom(context);
    const reason = validateReason(payload?.reason);
    const { record, approvals } = await loadState(issue.id);
    checkCanResubmit({ record, approvals, accountId });
    await saveRecord(issue.id, { ...record, changesRequested: null });
    await appendAudit(issue.id, { action: 'RESUBMITTED', accountId, role: ROLE_LABELS.builder, reason });
    return view(issue, accountId);
  })
);

export const handler = resolver.getDefinitions();
