// Forge KVS storage for model records, approvals and the audit log.
//
// Keys (issueId is Jira's numeric issue id):
//   model:<issueId>                 model record (roles, sample results); editable until first approval
//   approval:<issueId>:<stage>      one per stage, written with FAIL_IF_EXISTS so a stage is approved once
//   audit:<issueId>:<ms>:<rand>     one per event, written with FAIL_IF_EXISTS; never updated or deleted
import { kvs, WhereConditions } from '@forge/kvs';
import { STAGES } from './governance';

const modelKey = (issueId) => `model:${issueId}`;
const approvalKey = (issueId, stage) => `approval:${issueId}:${stage}`;
const auditPrefix = (issueId) => `audit:${issueId}:`;

export class AlreadyExistsError extends Error {}

export async function getRecord(issueId) {
  return (await kvs.get(modelKey(issueId))) ?? null;
}

export async function saveRecord(issueId, record) {
  await kvs.set(modelKey(issueId), record);
}

export async function getApprovals(issueId) {
  const values = await Promise.all(STAGES.map((s) => kvs.get(approvalKey(issueId, s.key))));
  const approvals = {};
  STAGES.forEach((s, i) => {
    if (values[i]) approvals[s.key] = values[i];
  });
  return approvals;
}

/** Write a value only if the key is new. Throws AlreadyExistsError if it was already there. */
async function createOnce(key, value) {
  try {
    await kvs.set(key, value, { keyPolicy: 'FAIL_IF_EXISTS' });
  } catch (err) {
    // The docs don't name the error code for this case, so confirm by reading the key.
    if ((await kvs.get(key)) !== undefined) throw new AlreadyExistsError(key);
    throw err;
  }
}

export async function createApproval(issueId, stage, approval) {
  await createOnce(approvalKey(issueId, stage), approval);
}

export async function appendAudit(issueId, event) {
  const at = Date.now();
  const id = `${String(at).padStart(15, '0')}:${Math.random().toString(36).slice(2, 10)}`;
  await createOnce(`${auditPrefix(issueId)}${id}`, { ...event, at: new Date(at).toISOString() });
}

/** All audit events for an issue, oldest first. */
export async function listAudit(issueId) {
  const events = [];
  let cursor;
  do {
    let query = kvs.query().where('key', WhereConditions.beginsWith(auditPrefix(issueId))).limit(100);
    if (cursor) query = query.cursor(cursor);
    const page = await query.getMany();
    for (const r of page.results) events.push({ key: r.key, ...r.value });
    cursor = page.nextCursor;
  } while (cursor);
  return events.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}
