import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import Budget from '../models/Budget.js';
import Expense from '../models/Expense.js';
import User from '../models/User.js';

const JWT_SECRET = 'integration-test-secret-that-is-long-enough';
const PASSWORD = 'correct-horse-battery';
const originalEnvironment = {
  jwtSecret: process.env.JWT_SECRET,
  nodeEnv: process.env.NODE_ENV
};

let mongoServer;

const bearer = (userId, expiresIn = '1h') => jwt.sign(
  {},
  JWT_SECRET,
  { subject: userId.toString(), expiresIn }
);

const createUser = (name, email) => User.create({
  name,
  email,
  passwordHash: 'test-password-hash'
});

const postExpense = (token, expense) => request(app)
  .post('/api/expenses')
  .set('Authorization', `Bearer ${token}`)
  .send(expense);

const putBudget = (token, budget) => request(app)
  .put('/api/budgets')
  .set('Authorization', `Bearer ${token}`)
  .send(budget);

beforeAll(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.NODE_ENV = 'test';
  mongoServer = await MongoMemoryServer.create({
    binary: { version: '7.0.14' }
  });
  await mongoose.connect(mongoServer.getUri());
  await Promise.all([User.init(), Expense.init(), Budget.init()]);
});

afterEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Expense.deleteMany({}),
    Budget.deleteMany({})
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }

  if (originalEnvironment.jwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalEnvironment.jwtSecret;
  }
  if (originalEnvironment.nodeEnv === undefined) {
    delete process.env.NODE_ENV;
  } else {
    process.env.NODE_ENV = originalEnvironment.nodeEnv;
  }
});

describe('authentication API', () => {
  test('registers with a password hash, logs in, and returns the current user', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Taylor Example',
        email: 'TAYLOR@example.com',
        password: PASSWORD
      });

    expect(registration.status).toBe(201);
    expect(registration.body.success).toBe(true);
    expect(registration.body.data.user).toMatchObject({
      name: 'Taylor Example',
      email: 'taylor@example.com'
    });
    expect(registration.body.data.user.passwordHash).toBeUndefined();
    expect(registration.body.data.token).toEqual(expect.any(String));

    const user = await User.findOne({ email: 'taylor@example.com' })
      .select('+passwordHash');
    expect(user.passwordHash).not.toBe(PASSWORD);
    expect(user.passwordHash).toMatch(/^\$2[aby]\$/);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'taylor@example.com', password: PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body.data.token).toEqual(expect.any(String));

    const currentUser = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.data.token}`);
    expect(currentUser.status).toBe(200);
    expect(currentUser.body.data.user).toMatchObject({
      id: user.id,
      email: 'taylor@example.com'
    });
    expect(currentUser.body.data.user.passwordHash).toBeUndefined();
  });

  test('reports invalid registration, duplicate email, and incorrect credentials', async () => {
    const invalidRegistration = await request(app)
      .post('/api/auth/register')
      .send({ name: '', email: 'bad-email', password: 'short' });
    expect(invalidRegistration.status).toBe(400);
    expect(invalidRegistration.body.success).toBe(false);
    expect(invalidRegistration.body.errors.length).toBeGreaterThan(0);

    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Taylor', email: 'taylor@example.com', password: PASSWORD })
      .expect(201);

    const duplicate = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Taylor Two', email: 'TAYLOR@example.com', password: PASSWORD });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toMatchObject({
      success: false,
      message: 'An account with this email already exists'
    });
    expect(duplicate.body.errors).toEqual([
      { field: 'email', message: 'Email is already registered' }
    ]);

    const invalidLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'taylor@example.com', password: 'wrong-password' });
    expect(invalidLogin.status).toBe(401);
    expect(invalidLogin.body).toMatchObject({
      success: false,
      message: 'Invalid email or password',
      errors: []
    });
  });

  test('rejects missing and expired authentication tokens', async () => {
    const user = await createUser('Taylor', 'taylor@example.com');

    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);
    expect(missing.body.message).toBe('Authentication required');

    const expiredToken = bearer(user.id, '-1s');
    const expired = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expired.status).toBe(401);
    expect(expired.body).toMatchObject({
      success: false,
      message: 'Authentication token is invalid or expired',
      errors: []
    });
  });
});

describe('expense API', () => {
  test('creates, filters, sorts, and paginates the authenticated users expenses', async () => {
    const user = await createUser('Taylor', 'taylor@example.com');
    const token = bearer(user.id);
    const anotherUserId = new mongoose.Types.ObjectId().toString();

    const expenses = [
      { amount: 3000, category: 'groceries', note: 'Groceries', date: '2026-03-05' },
      { amount: 1000, category: 'groceries', note: 'Coffee', date: '2026-03-31' },
      { amount: 5000, category: 'auto_cab', note: 'Cab ride', date: '2026-04-01' }
    ];

    const created = await Promise.all(expenses.map((expense, index) =>
      postExpense(token, {
        ...expense,
        ...(index === 0 ? { user: anotherUserId } : {})
      })
    ));
    created.forEach((response) => expect(response.status).toBe(201));
    expect(created[0].body.data.expense.user).toBe(user.id);
    expect(created[0].body.data.expense.currency).toBe('INR');
    expect(typeof created[0].body.data.expense.amount).toBe('number');

    const firstPage = await request(app)
      .get('/api/expenses')
      .query({
        category: 'groceries',
        startDate: '2026-03-01',
        endDate: '2026-03-31',
        page: 1,
        limit: 1,
        sortBy: 'amount',
        sortOrder: 'asc'
      })
      .set('Authorization', `Bearer ${token}`);
    expect(firstPage.status).toBe(200);
    expect(firstPage.body.data.expenses).toHaveLength(1);
    expect(firstPage.body.data.expenses[0].note).toBe('Coffee');
    expect(firstPage.body.data.pagination).toMatchObject({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2
    });

    const secondPage = await request(app)
      .get('/api/expenses')
      .query({
        category: 'groceries',
        startDate: '2026-03-01',
        endDate: '2026-03-31',
        page: 2,
        limit: 1,
        sortBy: 'amount',
        sortOrder: 'asc'
      })
      .set('Authorization', `Bearer ${token}`);
    expect(secondPage.body.data.expenses[0].note).toBe('Groceries');
  });

  test('rejects negative amounts, malformed ids, and invalid updates', async () => {
    const user = await createUser('Taylor', 'taylor@example.com');
    const token = bearer(user.id);

    const negative = await postExpense(token, {
      amount: -2,
      category: 'groceries',
      date: '2026-03-05'
    });
    expect(negative.status).toBe(400);
    expect(negative.body.errors.some(({ field }) => field === 'amount')).toBe(true);

    const excessPrecision = await postExpense(token, {
      amount: 25.123,
      category: 'groceries',
      date: '2026-03-05'
    });
    expect(excessPrecision.status).toBe(400);

    const created = await postExpense(token, {
      amount: 2500,
      category: 'groceries',
      note: 'Lunch',
      date: '2026-03-05'
    });
    const expenseId = created.body.data.expense._id;

    const badUpdate = await request(app)
      .patch(`/api/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: -500 });
    expect(badUpdate.status).toBe(400);
    expect(badUpdate.body.errors.some(({ field }) => field === 'amount')).toBe(true);

    for (const method of ['get', 'patch', 'delete']) {
      const invalidIdRequest = request(app)[method]('/api/expenses/not-a-mongo-id')
        .set('Authorization', `Bearer ${token}`);
      if (method === 'patch') invalidIdRequest.send({ note: 'Updated' });
      const invalidId = await invalidIdRequest;
      expect(invalidId.status).toBe(400);
      expect(invalidId.body.errors.some(({ field }) => field === 'id')).toBe(true);
    }
  });

  test('reads, updates, and deletes an expense owned by the caller', async () => {
    const user = await createUser('Taylor', 'taylor@example.com');
    const token = bearer(user.id);
    const created = await postExpense(token, {
      amount: 2500,
      category: 'groceries',
      note: 'Lunch',
      date: '2026-03-05'
    });
    const expenseId = created.body.data.expense._id;

    const read = await request(app)
      .get(`/api/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(read.status).toBe(200);
    expect(read.body.data.expense.user).toBe(user.id);

    const updated = await request(app)
      .patch(`/api/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 3000, note: 'Dinner' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.expense).toMatchObject({
      amount: 3000,
      note: 'Dinner',
      user: user.id
    });

    const deleted = await request(app)
      .delete(`/api/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(200);

    const missing = await request(app)
      .get(`/api/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(missing.status).toBe(404);
  });

  test('does not expose, update, or delete another users expense', async () => {
    const owner = await createUser('Owner', 'owner@example.com');
    const otherUser = await createUser('Other', 'other@example.com');
    const ownerToken = bearer(owner.id);
    const otherToken = bearer(otherUser.id);
    const created = await postExpense(ownerToken, {
      amount: 2500,
      category: 'groceries',
      note: 'Private lunch',
      date: '2026-03-05'
    });
    const expenseId = created.body.data.expense._id;

    const foreignRead = await request(app)
      .get(`/api/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    const foreignUpdate = await request(app)
      .patch(`/api/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ note: 'Tampered' });
    const foreignDelete = await request(app)
      .delete(`/api/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    const otherUsersList = await request(app)
      .get('/api/expenses')
      .set('Authorization', `Bearer ${otherToken}`);

    expect(foreignRead.status).toBe(404);
    expect(foreignUpdate.status).toBe(404);
    expect(foreignDelete.status).toBe(404);
    expect(otherUsersList.body.data.expenses).toHaveLength(0);
    expect(await Expense.countDocuments({ user: owner.id })).toBe(1);
  });
});

describe('monthly summary aggregation', () => {
  test('aggregates only the caller’s expenses and budgets for the requested month', async () => {
    const user = await createUser('Taylor', 'taylor@example.com');
    const otherUser = await createUser('Other', 'other@example.com');
    const token = bearer(user.id);
    const otherToken = bearer(otherUser.id);

    await postExpense(token, {
      amount: 10000,
      category: 'groceries',
      date: '2026-03-01'
    }).expect(201);
    await postExpense(token, {
      amount: 5000,
      category: 'groceries',
      date: '2026-03-31'
    }).expect(201);
    await postExpense(token, {
      amount: 20000,
      category: 'rent',
      date: '2026-03-15'
    }).expect(201);
    await postExpense(token, {
      amount: 50000,
      category: 'groceries',
      date: '2026-04-01'
    }).expect(201);
    await postExpense(otherToken, {
      amount: 99900,
      category: 'groceries',
      date: '2026-03-10'
    }).expect(201);

    await putBudget(token, {
      category: 'groceries',
      monthlyLimit: 20000,
      month: '2026-03'
    }).expect(200);
    await putBudget(token, {
      category: 'rent',
      monthlyLimit: 30000,
      month: '2026-03'
    }).expect(200);
    await putBudget(token, {
      category: 'auto_cab',
      monthlyLimit: 8000,
      month: '2026-03'
    }).expect(200);
    await putBudget(otherToken, {
      category: 'groceries',
      monthlyLimit: 1000,
      month: '2026-03'
    }).expect(200);

    const response = await request(app)
      .get('/api/summary')
      .query({ month: '2026-03' })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      period: 'month',
      month: '2026-03',
      totalSpent: 35000,
      totalBudget: 58000
    });
    expect(response.body.data.categories).toEqual([
      {
        category: 'groceries',
        spent: 15000,
        budget: 20000,
        remaining: 5000,
        percentUsed: 75
      },
      {
        category: 'rent',
        spent: 20000,
        budget: 30000,
        remaining: 10000,
        percentUsed: 66.67
      },
      {
        category: 'auto_cab',
        spent: 0,
        budget: 8000,
        remaining: 8000,
        percentUsed: 0
      }
    ]);
  });

  test('aggregates financial-year expenses and budgets using IST April-to-March bounds', async () => {
    const user = await createUser('Taylor', 'taylor@example.com');
    const token = bearer(user.id);

    await postExpense(token, {
      amount: 9000,
      category: 'groceries',
      date: '2026-03-31'
    }).expect(201);
    await postExpense(token, {
      amount: 10000,
      category: 'groceries',
      date: '2026-04-01'
    }).expect(201);
    await postExpense(token, {
      amount: 30000,
      category: 'groceries',
      date: '2027-03-31'
    }).expect(201);
    await postExpense(token, {
      amount: 50000,
      category: 'groceries',
      date: '2027-04-01'
    }).expect(201);

    await putBudget(token, {
      category: 'groceries',
      monthlyLimit: 5000,
      month: '2026-04'
    }).expect(200);
    await putBudget(token, {
      category: 'groceries',
      monthlyLimit: 6000,
      month: '2027-03'
    }).expect(200);
    await putBudget(token, {
      category: 'groceries',
      monthlyLimit: 9000,
      month: '2027-04'
    }).expect(200);

    const response = await request(app)
      .get('/api/summary')
      .query({ financialYear: '2026-27' })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      period: 'financialYear',
      financialYear: '2026-27',
      totalSpent: 40000,
      totalBudget: 11000,
      categories: [{
        category: 'groceries',
        spent: 40000,
        budget: 11000,
        remaining: -29000,
        percentUsed: 363.64
      }]
    });
  });
});
