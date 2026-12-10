import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adfToText, cleanIntake, approvedFigures, buildDocPage, docTitle, esc, fmtTime, chooseDocSpace } from '../src/agents/content.js';
import { deriveState } from '../src/governance.js';
import { SAMPLE_MODEL } from '../src/sampleData.js';

const roles = { builder: 'ann', sme: 'sam', validation: 'val', po: 'pat' };
const record = { roles, model: SAMPLE_MODEL, changesRequested: null };
const ap = (stage, accountId) => ({ stage, accountId, reason: `ok from ${accountId}`, at: '2026-12-10T10:00:00Z' });
const allApproved = { sme: ap('sme', 'sam'), validation: ap('validation', 'val'), po: ap('po', 'pat') };

test('adfToText flattens Jira rich text', () => {
  const adf = { type: 'doc', content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'Deposit beta for ' }, { type: 'text', text: 'savings' }] },
    { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'IRRBB return due 31 March' }] }] }] },
  ] };
  assert.equal(adfToText(adf), 'Deposit beta for savings\nIRRBB return due 31 March\n\n');
  assert.equal(adfToText(null), '');
});

test('cleanIntake strips bullets, bounds input, checks priority', () => {
  const out = cleanIntake({
    acceptanceCriteria: '1. Beta per product\n- Back-test 2022-23\n\n* Documented for SS1/23',
    suggestedPriority: 'high',
    priorityReason: 'IRRBB deadline',
    regulatoryDeadline: '',
  });
  assert.deepEqual(out.acceptanceCriteria, ['Beta per product', 'Back-test 2022-23', 'Documented for SS1/23']);
  assert.equal(out.suggestedPriority, 'High');
  assert.equal(out.regulatoryDeadline, null);
  assert.throws(() => cleanIntake({ acceptanceCriteria: 'x', suggestedPriority: 'Urgent!!' }), /must be one of/);
  assert.throws(() => cleanIntake({ acceptanceCriteria: '  \n ', suggestedPriority: 'Low' }), /at least one/);
  assert.equal(cleanIntake({ acceptanceCriteria: 'a\n'.repeat(50), suggestedPriority: 'Low' }).acceptanceCriteria.length, 12);
});

test('explainer gets no figures before acceptance', () => {
  const approvals = { sme: ap('sme', 'sam') };
  const out = approvedFigures({ issueKey: 'MH-1', record, approvals, state: deriveState(record, approvals), model: SAMPLE_MODEL });
  assert.equal(out.approved, false);
  assert.deepEqual(out.figures, []);
  assert.match(out.note, /Do not quote any numbers/);
});

test('explainer gets stored figures, flagged as sample data, after acceptance', () => {
  const out = approvedFigures({ issueKey: 'MH-1', record, approvals: allApproved, state: deriveState(record, allApproved), model: SAMPLE_MODEL });
  assert.equal(out.approved, true);
  assert.deepEqual(out.figures.map((f) => f.value), [0.42, 0.61, 0.55, 0.12]);
  assert.equal(out.sampleData, true);
  assert.match(out.note, /SAMPLE DATA/);
  assert.match(out.answerRules, /Do not compute any new number/);
});

test('doc page uses stored figures and escapes text', () => {
  const evil = { ...record, intake: { acceptanceCriteria: ['<script>alert(1)</script>'], suggestedPriority: 'High', priorityReason: 'a & b' } };
  const html = buildDocPage({
    issueKey: 'MH-1', issueUrl: 'https://x.atlassian.net/browse/MH-1', record: evil, approvals: allApproved,
    audit: [{ at: 't', accountId: 'sam', action: 'APPROVED', role: 'SME', reason: 'fine "quoted"' }],
    state: deriveState(evil, allApproved), model: SAMPLE_MODEL, generatedAt: '2026-12-10',
  });
  for (const v of ['0.42', '0.61', '0.55', '0.12']) assert.ok(html.includes(`<td>${v}</td>`), v);
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('a &amp; b'));
  assert.ok(html.includes('ri:account-id="val"'));
  assert.ok(html.includes('Sample data.'));
  assert.ok(!html.includes('Draft.'));
});

test('doc title and banner mark drafts', () => {
  const approvals = { sme: ap('sme', 'sam') };
  const state = deriveState(record, approvals);
  assert.match(docTitle({ issueKey: 'MH-1', model: SAMPLE_MODEL, accepted: false }), /^DRAFT - MH-1/);
  const html = buildDocPage({ issueKey: 'MH-1', record, approvals, audit: [], state, model: SAMPLE_MODEL, generatedAt: 'now' });
  assert.ok(html.includes('Draft.'));
  assert.equal(esc(`<"&'>`), '&lt;&quot;&amp;&#39;&gt;');
});

test('fmtTime renders ISO timestamps as minute-precision UTC', () => {
  assert.equal(fmtTime('2026-12-10T15:24:53.882Z'), '2026-12-10 15:24 UTC');
  assert.equal(fmtTime(undefined), '');
  assert.equal(fmtTime('not a date'), 'not a date');
});

test('chooseDocSpace: requested key must exist, default preferred, else first team space with a note', () => {
  const spaces = [
    { id: '1', key: '~abc', name: 'Personal', type: 'personal' },
    { id: '2', key: 'ZED', name: 'Zed team', type: 'global' },
    { id: '3', key: 'DS', name: 'Data Science', type: 'global' },
  ];
  // explicit key that exists
  assert.equal(chooseDocSpace({ requestedKey: 'ZED', defaultKey: 'MD', spaces }).space.id, '2');
  // explicit key that does not exist: error listing team spaces, never silently elsewhere
  const missing = chooseDocSpace({ requestedKey: 'NOPE', defaultKey: 'MD', spaces });
  assert.match(missing.error, /NOPE does not exist/);
  assert.match(missing.error, /DS \(Data Science\)/);
  // default exists
  const withMd = [...spaces, { id: '4', key: 'MD', name: 'Model Documentation', type: 'global' }];
  const d = chooseDocSpace({ requestedKey: null, defaultKey: 'MD', spaces: withMd });
  assert.equal(d.space.id, '4');
  assert.equal(d.note, null);
  // no default: first global space by name (Data Science before Zed team), with a note; never personal
  const f = chooseDocSpace({ requestedKey: null, defaultKey: 'MD', spaces });
  assert.equal(f.space.key, 'DS');
  assert.match(f.note, /No "MD" space found/);
  // no team spaces at all
  assert.match(chooseDocSpace({ requestedKey: null, defaultKey: 'MD', spaces: [spaces[0]] }).error, /no team space/);
});
