import Resolver from '@forge/resolver';

const resolver = new Resolver();

// Placeholder until model records are stored per issue.
resolver.define('getModel', () => ({
  name: 'Model request (sample data)',
  status: 'Not started',
}));

export const handler = resolver.getDefinitions();
