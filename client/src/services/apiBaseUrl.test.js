import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveApiBaseUrl } from './apiBaseUrl.js';

test('uses the same-origin API path on a deployed host without a configured URL', () => {
  assert.equal(
    resolveApiBaseUrl({ currentHostname: 'pennywise.vercel.app' }),
    '/api'
  );
});

test('ignores a loopback API URL when the app is deployed on a remote host', () => {
  assert.equal(
    resolveApiBaseUrl({
      apiUrl: 'http://localhost:5000/api',
      currentHostname: 'pennywise.vercel.app'
    }),
    '/api'
  );
});

test('uses localhost on a local app host and preserves a configured remote API URL', () => {
  assert.equal(
    resolveApiBaseUrl({ currentHostname: 'localhost' }),
    'http://localhost:5000/api'
  );
  assert.equal(
    resolveApiBaseUrl({
      apiUrl: 'https://api.example.com',
      currentHostname: 'pennywise.vercel.app'
    }),
    'https://api.example.com/api'
  );
});
