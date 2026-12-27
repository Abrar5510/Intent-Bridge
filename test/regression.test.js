// Offline checks, no network calls. Run: node --test test/*.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { APIExecutor } from '../src/core/APIExecutor.js';
import { APIRegistry } from '../src/core/APIRegistry.js';

test('buildRequest maps intent parameter names to API parameter names', () => {
  const api = new APIRegistry().findAPI('weather', 'GET', 'forecast');
  const { params } = new APIExecutor().buildRequest(api, { location: 'paris' });
  assert.equal(params.q, 'paris');
  assert.equal(params.location, undefined);
});

test('an API registered without endpoints is not found instead of throwing', () => {
  const registry = new APIRegistry();
  registry.register('custom', { name: 'Custom', baseUrl: 'https://example.invalid' });
  assert.equal(registry.findAPI('custom', 'GET', 'data'), null);
});
