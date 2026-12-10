import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  DynamicTable,
  Heading,
  Inline,
  Label,
  Link,
  LoadingButton,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  TextArea,
  User,
  UserPicker,
  xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const ROLE_ORDER = ['builder', 'sme', 'validation', 'po'];

const ACTION_LABELS = {
  ROLES_ASSIGNED: 'Roles assigned',
  APPROVED: 'Approved',
  CHANGES_REQUESTED: 'Changes requested',
  RESUBMITTED: 'Resubmitted',
  INTAKE_DRAFTED: 'Intake drafted (AI)',
  DOC_CREATED: 'Documentation created (AI)',
};

function IntakeCard({ intake }) {
  if (!intake) return null;
  return (
    <Stack space="space.100">
      <Inline space="space.100" alignBlock="center">
        <Heading size="xsmall">Acceptance criteria</Heading>
        <Lozenge appearance="discovery">AI draft</Lozenge>
      </Inline>
      <Text>
        Suggested priority: <Lozenge appearance="moved">{intake.suggestedPriority}</Lozenge>{' '}
        {intake.priorityReason}
      </Text>
      {intake.regulatoryDeadline && <Text>Regulatory deadline: {intake.regulatoryDeadline}</Text>}
      <Stack space="space.050">
        {intake.acceptanceCriteria.map((c, i) => (
          <Text key={i}>{`${i + 1}. ${c}`}</Text>
        ))}
      </Stack>
      <Text size="small" color="color.text.subtlest">
        Drafted by the Intake agent. The Product Owner confirms priority and scope.
      </Text>
    </Stack>
  );
}

function NextStep({ data }) {
  const { state, roles, accountId, stages } = data;
  const who = (id) =>
    id ? (
      <Inline space="space.050" alignBlock="center">
        <User accountId={id} />
        {id === accountId && <Text weight="semibold">(you)</Text>}
      </Inline>
    ) : null;

  if (state.status === 'ROLES_NOT_SET') {
    return (
      <SectionMessage appearance="information" title="Next: assign roles">
        <Text>
          Anyone who can edit this issue picks the model builder, SME, Model Validation and Product Owner. Tip: ask
          the ModelHub Intake agent in Rovo to draft acceptance criteria first.
        </Text>
      </SectionMessage>
    );
  }
  if (state.status === 'ACCEPTED') {
    return (
      <SectionMessage appearance="success" title="Accepted by SME, Model Validation and Product Owner">
        <Text>
          {data.documentation?.url
            ? 'Ask the ModelHub Explainer agent in Rovo to explain these approved figures.'
            : 'Next: ask the ModelHub Documentation agent in Rovo to write the Confluence page. The ModelHub Explainer agent can now quote these approved figures.'}
        </Text>
      </SectionMessage>
    );
  }
  const stage = stages.find((s) => s.key === state.currentStage);
  return (
    <SectionMessage appearance="information" title={`Next: ${stage?.label ?? state.label}`}>
      {who(roles?.[state.currentStage])}
    </SectionMessage>
  );
}

const cardStyle = xcss({
  padding: 'space.150',
  borderColor: 'color.border',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderRadius: 'border.radius',
});

const ErrorBanner = ({ error }) =>
  error ? (
    <SectionMessage appearance="error">
      <Text>{error}</Text>
    </SectionMessage>
  ) : null;

const formatTime = (iso) => (iso ? iso.replace('T', ' ').slice(0, 16) + ' UTC' : '');

function statusAppearance(state) {
  if (state.status === 'ACCEPTED') return 'success';
  if (state.status === 'CHANGES_REQUESTED') return 'moved';
  if (state.status === 'ROLES_NOT_SET') return 'default';
  return 'inprogress';
}

function StageRow({ stage, roles, state }) {
  const assignee = roles?.[stage.key];
  let lozenge = <Lozenge>Waiting</Lozenge>;
  if (stage.approval) lozenge = <Lozenge appearance="success">Approved</Lozenge>;
  else if (state.currentStage === stage.key && state.changesRequested)
    lozenge = <Lozenge appearance="moved">Changes requested</Lozenge>;
  else if (state.currentStage === stage.key) lozenge = <Lozenge appearance="inprogress">Current</Lozenge>;

  return (
    <Box xcss={cardStyle}>
      <Stack space="space.050">
        <Inline space="space.100" alignBlock="center" spread="space-between">
          <Text weight="semibold">{stage.label}</Text>
          {lozenge}
        </Inline>
        {assignee ? <User accountId={assignee} /> : <Text color="color.text.subtlest">Not assigned</Text>}
        {stage.approval && (
          <Text size="small" color="color.text.subtle">
            {formatTime(stage.approval.at)}: “{stage.approval.reason}”
          </Text>
        )}
      </Stack>
    </Box>
  );
}

function RolesForm({ data, onSave, busy, error }) {
  const [roles, setRoles] = useState(data.roles ?? {});
  const complete = ROLE_ORDER.every((r) => roles[r]);
  return (
    <Stack space="space.100">
      {ROLE_ORDER.map((r) => (
        <UserPicker
          key={r}
          name={r}
          label={data.roleLabels[r]}
          defaultValue={data.roles?.[r]}
          onChange={(user) => setRoles((prev) => ({ ...prev, [r]: user?.id }))}
        />
      ))}
      <Text size="small" color="color.text.subtle">
        Model Validation must be a different person from the model builder.
      </Text>
      <ErrorBanner error={error} />
      <Inline>
        <LoadingButton appearance="primary" isLoading={busy} isDisabled={!complete} onClick={() => onSave(roles)}>
          Save roles
        </LoadingButton>
      </Inline>
    </Stack>
  );
}

function ReviewForm({ data, busy, run, error }) {
  // Uncontrolled TextArea: a controlled value round-trips through the UI Kit bridge on
  // every keystroke and drops characters when typing fast. Remount (new key) to clear it.
  const [reason, setReason] = useState('');
  const [formKey, setFormKey] = useState(0);
  const { viewer, state } = data;
  if (!viewer.canApprove && !viewer.canRequestChanges && !viewer.canResubmit) return null;

  const submit = (name, payload) =>
    run(name, payload).then((ok) => {
      if (ok) {
        setReason('');
        setFormKey((k) => k + 1);
      }
    });
  const title = viewer.canResubmit ? 'Resubmit for review' : `Your review: ${data.stages.find((s) => s.key === state.currentStage)?.label}`;

  return (
    <Stack space="space.100">
      <Heading size="xsmall">{title}</Heading>
      <Label labelFor="reason">Reason (recorded in the audit log)</Label>
      <TextArea
        key={formKey}
        id="reason"
        name="reason"
        placeholder={viewer.canResubmit ? 'What did you change?' : 'Why are you approving or asking for changes?'}
        onChange={(e) => setReason(e.target.value)}
      />
      <ErrorBanner error={error} />
      <Inline space="space.100">
        {viewer.canApprove && (
          <LoadingButton appearance="primary" isLoading={busy} onClick={() => submit('approve', { stage: state.currentStage, reason })}>
            Approve
          </LoadingButton>
        )}
        {viewer.canRequestChanges && (
          <Button appearance="warning" isDisabled={busy} onClick={() => submit('requestChanges', { stage: state.currentStage, reason })}>
            Request changes
          </Button>
        )}
        {viewer.canResubmit && (
          <LoadingButton appearance="primary" isLoading={busy} onClick={() => submit('resubmit', { reason })}>
            Resubmit
          </LoadingButton>
        )}
      </Inline>
    </Stack>
  );
}

function AuditTable({ audit }) {
  const head = {
    cells: [
      { key: 'when', content: 'When' },
      { key: 'who', content: 'Who' },
      { key: 'what', content: 'Action' },
      { key: 'why', content: 'Reason' },
    ],
  };
  const rows = [...audit].reverse().map((e) => ({
    key: e.id,
    cells: [
      { key: 'when', content: formatTime(e.at) },
      { key: 'who', content: <User accountId={e.accountId} /> },
      { key: 'what', content: `${ACTION_LABELS[e.action] ?? e.action}${e.role ? ` (${e.role})` : ''}` },
      { key: 'why', content: e.reason ?? '' },
    ],
  }));
  return (
    <DynamicTable
      head={head}
      rows={rows}
      rowsPerPage={5}
      emptyView={<Text>No activity yet.</Text>}
    />
  );
}

const App = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [errorAt, setErrorAt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [editingRoles, setEditingRoles] = useState(false);

  const run = async (name, payload) => {
    setBusy(true);
    setError(null);
    setErrorAt(name === 'assignRoles' ? 'roles' : name === 'getModel' ? 'top' : 'review');
    try {
      const res = await invoke(name, payload);
      if (res.ok) {
        setData(res);
        return true;
      }
      setError(res.error);
      return false;
    } catch (e) {
      setError('Could not reach ModelHub. Try again.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    run('getModel');
  }, []);

  if (!data) {
    return error ? (
      <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>
    ) : (
      <Spinner label="Loading model" />
    );
  }

  const { model, state, viewer, roles } = data;
  const showRolesForm = viewer.canAssignRoles && (!roles || editingRoles);

  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Inline space="space.100" alignBlock="center">
          <Heading size="small">{model.name}</Heading>
          {model.isSampleData && <Lozenge appearance="new">Sample data</Lozenge>}
        </Inline>
        <Inline space="space.100" alignBlock="center">
          <Text color="color.text.subtle">{model.type} · v{model.version}</Text>
          <Lozenge appearance={statusAppearance(state)} isBold>{state.label}</Lozenge>
        </Inline>
      </Stack>

      {errorAt === 'top' && <ErrorBanner error={error} />}

      {data.changesRequested ? (
        <SectionMessage appearance="warning" title="Changes requested: model builder resubmits next">
          <Stack space="space.050">
            <Text>“{data.changesRequested.reason}”</Text>
            {roles?.builder && <User accountId={roles.builder} />}
          </Stack>
        </SectionMessage>
      ) : (
        <NextStep data={data} />
      )}

      <IntakeCard intake={data.intake} />

      {data.documentation?.url && (
        <SectionMessage appearance="success" title="Model documentation">
          <Link href={data.documentation.url} openNewTab>
            {data.documentation.title}
          </Link>
        </SectionMessage>
      )}

      <Stack space="space.100">
        <Heading size="xsmall">Results (sample data)</Heading>
        <DynamicTable
          head={{ cells: [{ key: 'p', content: 'Product' }, { key: 'b', content: 'Deposit beta' }] }}
          rows={model.results.map((r) => ({
            key: r.product,
            cells: [{ key: 'p', content: r.product }, { key: 'b', content: r.beta.toFixed(2) }],
          }))}
        />
      </Stack>

      <Stack space="space.100">
        <Inline spread="space-between" alignBlock="center">
          <Heading size="xsmall">Roles</Heading>
          {viewer.canAssignRoles && roles && !editingRoles && (
            <Button appearance="subtle" onClick={() => setEditingRoles(true)}>Edit roles</Button>
          )}
        </Inline>
        {showRolesForm ? (
          <RolesForm
            data={data}
            busy={busy}
            error={errorAt === 'roles' ? error : null}
            onSave={(r) => run('assignRoles', { roles: r }).then((ok) => ok && setEditingRoles(false))}
          />
        ) : (
          <Stack space="space.050">
            {ROLE_ORDER.map((r) => (
              <Inline key={r} space="space.100" alignBlock="center">
                <Text color="color.text.subtle">{data.roleLabels[r]}:</Text>
                {roles?.[r] ? <User accountId={roles[r]} /> : <Text>Not assigned</Text>}
              </Inline>
            ))}
            {!viewer.canAssignRoles && data.stages.some((s) => s.approval) && (
              <Text size="small" color="color.text.subtlest">Roles are locked after the first approval.</Text>
            )}
          </Stack>
        )}
      </Stack>

      <Stack space="space.100">
        <Heading size="xsmall">Approval chain</Heading>
        {data.stages.map((s) => (
          <StageRow key={s.key} stage={s} roles={roles} state={state} />
        ))}
      </Stack>

      <ReviewForm data={data} busy={busy} run={run} error={errorAt === 'review' ? error : null} />

      <Stack space="space.100">
        <Heading size="xsmall">Audit log</Heading>
        <AuditTable audit={data.audit} />
      </Stack>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
