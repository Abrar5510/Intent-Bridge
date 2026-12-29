// Offline checks, no network calls. Run: node --test test/*.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { APIExecutor } from '../src/core/APIExecutor.js';
import { APIRegistry } from '../src/core/APIRegistry.js';
import { IntentParser } from '../src/core/IntentParser.js';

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

test('place and topic names keep every word and their capitals', () => {
  const parse = (text) => new IntentParser().parseWithRegex(text).parameters;
  assert.equal(parse('get weather in New York').location, 'New York');
  assert.equal(parse("what's the weather like in Rio de Janeiro today?").location, 'Rio de Janeiro');
  assert.equal(parse('weather Lahore').location, 'Lahore');
  assert.equal(parse('weather').location, 'London');
  assert.equal(parse('get news about space travel').topic, 'space travel');
  assert.equal(parse('show me the latest news').topic, 'technology');
});

test('a weather request uses the current-weather endpoint, whose reply the normalizer reads', () => {
  const { service, action, resource } = new IntentParser().parseWithRegex('weather in Paris');
  assert.equal(new APIRegistry().findAPI(service, action, resource).selectedEndpoint.path, '/weather');
});
