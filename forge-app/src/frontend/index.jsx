import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Heading, Text, Lozenge, Stack, SectionMessage } from '@forge/react';
import { invoke } from '@forge/bridge';

const App = () => {
  const [model, setModel] = useState(null);

  useEffect(() => {
    invoke('getModel').then(setModel);
  }, []);

  if (!model) return <Text>Loading…</Text>;

  return (
    <Stack space="space.100">
      <Heading size="small">{model.name}</Heading>
      <Text>
        Status: <Lozenge appearance="inprogress">{model.status}</Lozenge>
      </Text>
      <Text>Approval chain: SME → Model Validation → Product Owner</Text>
      <SectionMessage appearance="information">
        <Text>Sample data. Approval gates are coming next.</Text>
      </SectionMessage>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
