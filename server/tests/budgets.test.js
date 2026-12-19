import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import request from 'supertest';
import app from '../app.js';
import Budget from '../models/Budget.js';
import { createAuthToken } from '../utils/jwt.js';

const previousSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'budget-test-secret';
const userId = '507f1f77bcf86cd799439011';
const token = createAuthToken(userId);

after(() => {
  if (previousSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = previousSecret;
  }
});

test('budget list validates its month before querying the database', async () => {
  const response = await request(app)
    .get('/api/budgets?month=2026-13')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 400);
  assert.equal(response.body.errors[0].field, 'month');
});

test('budget upsert is scoped to the authenticated user', async () => {
  const originalFindOneAndUpdate = Budget.findOneAndUpdate;
  let filter;
  let update;
  let options;
  Budget.findOneAndUpdate = async (...args) => {
    [filter, update, options] = args;
    return {
      _id: '507f1f77bcf86cd799439013',
      user: userId,
      category: 'groceries',
      monthlyLimit: 25000,
      month: '2026-03'
    };
  };

  try {
    const response = await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: 'groceries', monthlyLimit: 25000, month: '2026-03' });

    assert.equal(response.status, 200);
    assert.equal(filter.user, userId);
    assert.equal(filter.category, 'groceries');
    assert.equal(filter.month, '2026-03');
    assert.equal(update.$set.user, userId);
    assert.equal(options.upsert, true);
  } finally {
    Budget.findOneAndUpdate = originalFindOneAndUpdate;
  }
});
