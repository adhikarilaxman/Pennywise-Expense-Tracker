import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import request from 'supertest';
import app from '../app.js';

after(() => {
  delete process.env.NODE_ENV;
});

test('GET /api/health reports service status', async () => {
  const response = await request(app).get('/api/health');

  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'ok');
  assert.equal(typeof response.body.timestamp, 'string');
});
