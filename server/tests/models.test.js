import assert from 'node:assert/strict';
import { test } from 'node:test';
import Budget from '../models/Budget.js';
import Expense from '../models/Expense.js';
import User from '../models/User.js';

const userId = '507f1f77bcf86cd799439011';

test('User normalizes email and requires credentials', async () => {
  const user = new User({
    name: '  Alex Example ',
    email: '  ALEX@example.com ',
    passwordHash: 'hashed-password'
  });

  await user.validate();

  assert.equal(user.name, 'Alex Example');
  assert.equal(user.email, 'alex@example.com');
  assert.ok(User.schema.indexes().some(([keys, options]) =>
    keys.email === 1 && options.unique
  ));
});

test('Expense rejects non-positive amounts and unsupported categories', async () => {
  const expense = new Expense({
    user: userId,
    amount: 0,
    category: 'unlisted',
    date: '2026-01-15'
  });

  await assert.rejects(expense.validate(), (error) => {
    assert.equal(error.errors.amount.message, 'Expense amount must be greater than INR 0 and have no more than 2 decimal places');
    assert.match(error.errors.category.message, /supported categories/);
    return true;
  });

  assert.ok(Expense.schema.indexes().some(([keys]) =>
    keys.user === 1 && keys.date === -1
  ));

  const validExpense = new Expense({
    user: userId,
    amount: 1250.5,
    category: 'groceries',
    date: '2026-01-15'
  });
  await validExpense.validate();
  assert.equal(validExpense.currency, 'INR');
  assert.equal(typeof validExpense.amount, 'number');
});

test('Budget validates month format and positive limits', async () => {
  const budget = new Budget({
    user: userId,
    category: 'food',
    monthlyLimit: -1,
    month: '2026-13'
  });

  await assert.rejects(budget.validate(), (error) => {
    assert.equal(error.errors.monthlyLimit.message, 'Monthly limit must be greater than INR 0 and have no more than 2 decimal places');
    assert.equal(error.errors.month.message, 'Budget month must be in YYYY-MM format');
    return true;
  });

  assert.ok(Budget.schema.indexes().some(([keys, options]) =>
    keys.user === 1 && keys.category === 1 && keys.month === 1 && options.unique
  ));

  const validBudget = new Budget({
    user: userId,
    category: 'groceries',
    monthlyLimit: 12500,
    month: '2026-01'
  });
  await validBudget.validate();
  assert.equal(validBudget.currency, 'INR');
});
