import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateRoles,
  validateReason,
  deriveState,
  checkCanApprove,
  checkCanReview,
  checkCanResubmit,
  checkCanAssignRoles,
  viewerActions,
} from '../src/governance.js';

const roles = { builder: 'ann', sme: 'sam', validation: 'val', po: 'pat' };
const record = { roles, changesRequested: null };
const approved = (stage, accountId) => ({ stage, accountId, reason: 'looks good', at: '2026-12-10T00:00:00Z' });
const code = (fn) => {
  try {
    fn();
    return 'OK';
  } catch (e) {
    return e.code;
  }
};

test('roles: all four required, validator must differ from builder', () => {
  assert.equal(code(() => validateRoles({ ...roles, po: '' })), 'ROLE_MISSING');
  assert.equal(code(() => validateRoles({ ...roles, validation: 'ann' })), 'SEPARATION_OF_DUTIES');
  assert.deepEqual(validateRoles(roles), roles);
});

test('one person may hold SME and PO, but never builder + validation', () => {
  assert.equal(code(() => validateRoles({ ...roles, sme: 'pat' })), 'OK');
});

test('reason must be meaningful', () => {
  assert.equal(code(() => validateReason('ok')), 'REASON_REQUIRED');
  assert.equal(code(() => validateReason('x'.repeat(1001))), 'REASON_TOO_LONG');
  assert.equal(validateReason('  Back-test within tolerance  '), 'Back-test within tolerance');
});

test('state moves SME -> Validation -> PO -> Accepted', () => {
  assert.equal(deriveState(null, {}).status, 'ROLES_NOT_SET');
  assert.equal(deriveState(record, {}).status, 'AWAITING_SME');
  assert.equal(deriveState(record, { sme: approved('sme', 'sam') }).status, 'AWAITING_VALIDATION');
  const all = { sme: approved('sme', 'sam'), validation: approved('validation', 'val'), po: approved('po', 'pat') };
  assert.equal(deriveState(record, all).status, 'ACCEPTED');
});

test('only the assigned person can act, and only at the current stage', () => {
  assert.equal(code(() => checkCanApprove({ record, approvals: {}, stageKey: 'sme', accountId: 'val' })), 'NOT_ASSIGNED');
  assert.equal(code(() => checkCanApprove({ record, approvals: {}, stageKey: 'validation', accountId: 'val' })), 'OUT_OF_ORDER');
  assert.equal(code(() => checkCanApprove({ record, approvals: {}, stageKey: 'sme', accountId: 'sam' })), 'OK');
});

test('a stage cannot be approved twice', () => {
  const approvals = { sme: approved('sme', 'sam') };
  assert.equal(code(() => checkCanApprove({ record, approvals, stageKey: 'sme', accountId: 'sam' })), 'ALREADY_APPROVED');
});

test('builder can never validate, even if the record was tampered with', () => {
  const bad = { roles: { ...roles, validation: 'ann' } };
  const approvals = { sme: approved('sme', 'sam') };
  assert.equal(code(() => checkCanApprove({ record: bad, approvals, stageKey: 'validation', accountId: 'ann' })), 'SEPARATION_OF_DUTIES');
});

test('changes requested blocks approval until the builder resubmits', () => {
  const cr = { ...record, changesRequested: { stage: 'sme', by: 'sam', reason: 'fix data' } };
  assert.equal(code(() => checkCanApprove({ record: cr, approvals: {}, stageKey: 'sme', accountId: 'sam' })), 'CHANGES_OUTSTANDING');
  assert.equal(code(() => checkCanResubmit({ record: cr, approvals: {}, accountId: 'sam' })), 'NOT_ASSIGNED');
  assert.equal(code(() => checkCanResubmit({ record: cr, approvals: {}, accountId: 'ann' })), 'OK');
  assert.equal(code(() => checkCanResubmit({ record, approvals: {}, accountId: 'ann' })), 'NOTHING_TO_RESUBMIT');
  assert.equal(code(() => checkCanReview({ record: cr, approvals: {}, stageKey: 'sme', accountId: 'sam' })), 'OK');
});

test('roles lock after the first approval', () => {
  assert.equal(code(() => checkCanAssignRoles({})), 'OK');
  assert.equal(code(() => checkCanAssignRoles({ sme: approved('sme', 'sam') })), 'ROLES_LOCKED');
});

test('viewer actions match the rules', () => {
  assert.deepEqual(viewerActions({ record, approvals: {}, accountId: 'sam' }), {
    canApprove: true, canRequestChanges: true, canResubmit: false, canAssignRoles: true,
  });
  assert.deepEqual(viewerActions({ record, approvals: {}, accountId: 'val' }), {
    canApprove: false, canRequestChanges: false, canResubmit: false, canAssignRoles: true,
  });
});
