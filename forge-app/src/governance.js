// Approval rules for a model request. Pure functions: no Forge imports, so they
// can be unit-tested with `node --test`.

export const STAGES = [
  { key: 'sme', label: 'SME review' },
  { key: 'validation', label: 'Model Validation' },
  { key: 'po', label: 'Product Owner acceptance' },
];

export const ROLE_KEYS = ['builder', 'sme', 'validation', 'po'];

export const ROLE_LABELS = {
  builder: 'Model builder',
  sme: 'SME',
  validation: 'Model Validation',
  po: 'Product Owner',
};

export const MIN_REASON_LENGTH = 5;
export const MAX_REASON_LENGTH = 1000;

export class RuleError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

/** Check a role assignment. Returns the cleaned roles or throws RuleError. */
export function validateRoles(roles) {
  const cleaned = {};
  for (const key of ROLE_KEYS) {
    const id = roles?.[key];
    if (typeof id !== 'string' || id.trim() === '') {
      throw new RuleError('ROLE_MISSING', `${ROLE_LABELS[key]} must be assigned.`);
    }
    cleaned[key] = id.trim();
  }
  if (cleaned.validation === cleaned.builder) {
    throw new RuleError(
      'SEPARATION_OF_DUTIES',
      'Model Validation must be a different person from the model builder.'
    );
  }
  return cleaned;
}

export function validateReason(reason) {
  const text = typeof reason === 'string' ? reason.trim() : '';
  if (text.length < MIN_REASON_LENGTH) {
    throw new RuleError('REASON_REQUIRED', `Give a reason of at least ${MIN_REASON_LENGTH} characters.`);
  }
  if (text.length > MAX_REASON_LENGTH) {
    throw new RuleError('REASON_TOO_LONG', `Keep the reason under ${MAX_REASON_LENGTH} characters.`);
  }
  return text;
}

/**
 * Work out the workflow state.
 * record.changesRequested is { stage, by, at } while a change request is open, else null.
 * approvals: { [stageKey]: approvalRecord }
 */
export function deriveState(record, approvals) {
  if (!record?.roles) {
    return { status: 'ROLES_NOT_SET', label: 'Roles not assigned', currentStage: null, changesRequested: false };
  }
  const currentStage = STAGES.find((s) => !approvals[s.key])?.key ?? null;
  if (!currentStage) {
    return { status: 'ACCEPTED', label: 'Accepted', currentStage: null, changesRequested: false };
  }
  const changesRequested = !!record.changesRequested;
  const stage = STAGES.find((s) => s.key === currentStage);
  return {
    status: changesRequested ? 'CHANGES_REQUESTED' : `AWAITING_${currentStage.toUpperCase()}`,
    label: changesRequested ? `Changes requested (${stage.label})` : `Awaiting ${stage.label}`,
    currentStage,
    changesRequested,
  };
}

/** Throws RuleError unless accountId may approve or request changes at stageKey. */
export function checkCanReview({ record, approvals, stageKey, accountId }) {
  const stage = STAGES.find((s) => s.key === stageKey);
  if (!stage) throw new RuleError('UNKNOWN_STAGE', 'Unknown approval stage.');
  if (!record?.roles) throw new RuleError('ROLES_NOT_SET', 'Assign roles before reviewing.');
  if (approvals[stageKey]) {
    throw new RuleError('ALREADY_APPROVED', `${stage.label} has already been approved.`);
  }
  if (record.roles[stageKey] !== accountId) {
    throw new RuleError('NOT_ASSIGNED', `Only the assigned ${ROLE_LABELS[stageKey]} can act at this stage.`);
  }
  if (stageKey === 'validation' && accountId === record.roles.builder) {
    throw new RuleError('SEPARATION_OF_DUTIES', 'The model builder cannot validate their own model.');
  }
  const state = deriveState(record, approvals);
  if (state.currentStage !== stageKey) {
    throw new RuleError('OUT_OF_ORDER', 'Earlier stages must be approved first.');
  }
  return state;
}

export function checkCanApprove(args) {
  const state = checkCanReview(args);
  if (state.changesRequested) {
    throw new RuleError('CHANGES_OUTSTANDING', 'The builder must resubmit before this stage can be approved.');
  }
}

export function checkCanResubmit({ record, approvals, accountId }) {
  if (!record?.roles) throw new RuleError('ROLES_NOT_SET', 'Assign roles first.');
  if (record.roles.builder !== accountId) {
    throw new RuleError('NOT_ASSIGNED', 'Only the model builder can resubmit.');
  }
  if (!deriveState(record, approvals).changesRequested) {
    throw new RuleError('NOTHING_TO_RESUBMIT', 'No changes have been requested.');
  }
}

/** Roles can change only before the first approval. */
export function checkCanAssignRoles(approvals) {
  if (Object.keys(approvals).length > 0) {
    throw new RuleError('ROLES_LOCKED', 'Roles are locked once the first approval is recorded.');
  }
}

/** What the current viewer can do, for the UI. The server still enforces every rule. */
export function viewerActions({ record, approvals, accountId }) {
  const tryRule = (fn) => {
    try {
      fn();
      return true;
    } catch (e) {
      if (e instanceof RuleError) return false;
      throw e;
    }
  };
  const state = deriveState(record, approvals);
  const stageKey = state.currentStage;
  return {
    canApprove: !!stageKey && tryRule(() => checkCanApprove({ record, approvals, stageKey, accountId })),
    canRequestChanges:
      !!stageKey &&
      !state.changesRequested &&
      tryRule(() => checkCanReview({ record, approvals, stageKey, accountId })),
    canResubmit: tryRule(() => checkCanResubmit({ record, approvals, accountId })),
    canAssignRoles: Object.keys(approvals).length === 0,
  };
}
