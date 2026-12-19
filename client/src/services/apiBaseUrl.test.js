import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveApiBaseUrl } from './apiBaseUrl.js';

test('uses the same-origin API path in production when no API URL is configured', () => {
  assert.equal(
    resolveApiBaseUrl({ isDevelopment: false, isProduction: true }),
    '/api'
  );
});

test('ignores a loopback API URL in production', () => {
  assert.equal(
    resolveApiBaseUrl({
      apiUrl: 'http://localhost:5000/api',
      isDevelopment: false,
      isProduction: true
    }),
    '/api'
  );
});

test('uses localhost in development and preserves a configured remote API URL', () => {
  assert.equal(
    resolveApiBaseUrl({ isDevelopment: true, isProduction: false }),
    'http://localhost:5000/api'
  );
  assert.equal(
    resolveApiBaseUrl({
      apiUrl: 'https://api.example.com',
      isDevelopment: false,
      isProduction: true
    }),
    'https://api.example.com/api'
  );
});
