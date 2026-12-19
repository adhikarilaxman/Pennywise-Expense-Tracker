import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getFinancialYearBounds,
  getFinancialYearMonths,
  getIstDateBounds,
  getIstMonthBounds
} from '../utils/dateRanges.js';

test('calculates month and inclusive day bounds at IST midnight', () => {
  const monthBounds = getIstMonthBounds('2026-03');
  assert.equal(monthBounds.start.toISOString(), '2026-02-28T18:30:00.000Z');
  assert.equal(monthBounds.end.toISOString(), '2026-03-31T18:30:00.000Z');

  const dateBounds = getIstDateBounds('2026-03-01', '2026-03-31');
  assert.equal(dateBounds.start.toISOString(), '2026-02-28T18:30:00.000Z');
  assert.equal(dateBounds.end.toISOString(), '2026-03-31T18:30:00.000Z');
});

test('calculates April-to-March financial-year boundaries and budget months', () => {
  const bounds = getFinancialYearBounds('2026-27');
  assert.equal(bounds.start.toISOString(), '2026-03-31T18:30:00.000Z');
  assert.equal(bounds.end.toISOString(), '2027-03-31T18:30:00.000Z');
  assert.deepEqual(getFinancialYearMonths('2026-27'), [
    '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09',
    '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03'
  ]);
});
