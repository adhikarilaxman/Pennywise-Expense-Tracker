import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import app from '../app.js';
import errorHandler from '../middleware/errorHandler.js';

test('invalid registration input returns the consistent validation error shape', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: ' ', email: 'not-an-email', password: 'short' });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.message, 'Validation failed');
  assert.ok(Array.isArray(response.body.errors));
  assert.deepEqual(
    response.body.errors.map(({ field }) => field),
    ['name', 'email', 'password']
  );
});

test('GET /api/auth/me requires a bearer token', async () => {
  const response = await request(app).get('/api/auth/me');

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, {
    success: false,
    message: 'Authentication required',
    errors: []
  });
});

test('GET /api/auth/me rejects an invalid bearer token', async () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret';

  try {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.token.value');

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, 'Authentication token is invalid or expired');
    assert.deepEqual(response.body.errors, []);
  } finally {
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  }
});

test('invalid login input returns validation details', async () => {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'invalid', password: '' });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.message, 'Validation failed');
  assert.deepEqual(
    response.body.errors.map(({ field }) => field),
    ['email', 'password']
  );
});

test('duplicate email errors return conflict status and the standard shape', () => {
  let statusCode;
  let responseBody;
  const response = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  errorHandler({ code: 11000, keyPattern: { email: 1 } }, {}, response, () => {});

  assert.equal(statusCode, 409);
  assert.deepEqual(responseBody, {
    success: false,
    message: 'An account with this email already exists',
    errors: [{
      field: 'email',
      message: 'Email is already registered'
    }]
  });
});
