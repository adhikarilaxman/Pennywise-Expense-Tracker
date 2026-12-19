import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatCompactCurrency, formatCurrency } from './formatCurrency.js';

test('formats INR using Indian digit grouping and two decimal places', () => {
  assert.equal(formatCurrency(100000), '₹1,00,000.00');
  assert.equal(formatCurrency(1234567.89), '₹12,34,567.89');
});

test('formats large chart values with Indian compact units', () => {
  assert.equal(formatCompactCurrency(1200), '₹1.2K');
  assert.equal(formatCompactCurrency(350000), '₹3.5L');
  assert.equal(formatCompactCurrency(12000000), '₹1.2Cr');
});
