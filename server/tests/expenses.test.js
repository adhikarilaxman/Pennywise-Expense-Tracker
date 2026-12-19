import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import request from 'supertest';
import app from '../app.js';
import Budget from '../models/Budget.js';
import Expense from '../models/Expense.js';
import { createAuthToken } from '../utils/jwt.js';

const previousSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'expense-test-secret';
const userId = '507f1f77bcf86cd799439011';
const token = createAuthToken(userId);

after(() => {
  if (previousSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = previousSecret;
  }
});

test('expense routes require authentication', async () => {
  const response = await request(app).get('/api/expenses');

  assert.equal(response.status, 401);
  assert.equal(response.body.success, false);
});

test('expense list validates pagination and date range filters', async () => {
  const response = await request(app)
    .get('/api/expenses?page=0&startDate=2026-03-10&endDate=2026-03-01')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.deepEqual(
    response.body.errors.map(({ field }) => field),
    ['page', 'endDate']
  );
});

test('expense creation validates amount and category while allowing omitted note and date', async () => {
  const response = await request(app)
    .post('/api/expenses')
    .set('Authorization', `Bearer ${token}`)
    .send({ amount: 0, category: 'unlisted' });

  assert.equal(response.status, 400);
  assert.deepEqual(
    response.body.errors.map(({ field }) => field),
    ['amount', 'category']
  );
});

test('expense updates reject attempts to change only non-editable fields', async () => {
  const response = await request(app)
    .patch('/api/expenses/507f1f77bcf86cd799439011')
    .set('Authorization', `Bearer ${token}`)
    .send({ user: '507f1f77bcf86cd799439012' });

  assert.equal(response.status, 400);
  assert.equal(response.body.errors[0].message, 'At least one editable expense field is required');
});

test('expense lookup scopes by owner and returns not found for other users records', async () => {
  const originalFindOne = Expense.findOne;
  let filter;
  Expense.findOne = async (query) => {
    filter = query;
    return null;
  };

  try {
    const response = await request(app)
      .get(`/api/expenses/${userId}`)
      .set('Authorization', `Bearer ${token}`);

    assert.equal(response.status, 404);
    assert.equal(response.body.message, 'Expense not found');
    assert.equal(filter.user, userId);
    assert.equal(filter._id, userId);
  } finally {
    Expense.findOne = originalFindOne;
  }
});

test('monthly summary requires a YYYY-MM month', async () => {
  const response = await request(app)
    .get('/api/summary?month=2026-13')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.errors[0].field, 'month');
});

test('monthly summary combines aggregated spending with the authenticated users budgets', async () => {
  const originalAggregate = Expense.aggregate;
  const originalBudgetFind = Budget.find;
  let pipeline;
  let budgetFilter;
  Expense.aggregate = async (value) => {
    pipeline = value;
    return [
      { _id: 'groceries', spent: 8000 },
      { _id: 'rent', spent: 5000 }
    ];
  };
  Budget.find = (filter) => {
    budgetFilter = filter;
    return {
      select() {
        return this;
      },
      async lean() {
        return [
          { category: 'groceries', monthlyLimit: 10000 },
          { category: 'auto_cab', monthlyLimit: 6000 }
        ];
      }
    };
  };

  try {
    const response = await request(app)
      .get('/api/summary?month=2026-03')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(pipeline[0].$match.user.toString(), userId);
    assert.equal(pipeline[0].$match.date.$gte.toISOString(), '2026-02-28T18:30:00.000Z');
    assert.equal(pipeline[0].$match.date.$lt.toISOString(), '2026-03-31T18:30:00.000Z');
    assert.equal(budgetFilter.user.toString(), userId);
    assert.deepEqual(budgetFilter.month.$in, ['2026-03']);
    assert.deepEqual(response.body.data, {
      period: 'month',
      month: '2026-03',
      totalSpent: 13000,
      totalBudget: 16000,
      categories: [
        {
          category: 'groceries',
          spent: 8000,
          budget: 10000,
          remaining: 2000,
          percentUsed: 80
        },
        {
          category: 'rent',
          spent: 5000,
          budget: null,
          remaining: null,
          percentUsed: null
        },
        {
          category: 'auto_cab',
          spent: 0,
          budget: 6000,
          remaining: 6000,
          percentUsed: 0
        }
      ]
    });
  } finally {
    Expense.aggregate = originalAggregate;
    Budget.find = originalBudgetFind;
  }
});
