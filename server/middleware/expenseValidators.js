import { body, param, query } from 'express-validator';
import { EXPENSE_CATEGORIES } from '../models/categories.js';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const FINANCIAL_YEAR_PATTERN = /^\d{4}-\d{2}$/;
const isValidMoney = (value) => Number.isFinite(Number(value))
  && Number(value) > 0
  && /^\d+(?:\.\d{1,2})?$/.test(String(value));
const isDateOnly = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);

const hasBodyField = (req, field) => Object.hasOwn(req.body || {}, field);

const validateExpenseFields = (optional) => {
  const amount = body('amount');
  const category = body('category');

  if (!optional) {
    amount.exists().withMessage('Amount is required').bail();
    category.exists().withMessage('Category is required').bail();
  }

  return [
    amount
      .if((_, { req }) => !optional || hasBodyField(req, 'amount'))
      .isFloat({ gt: 0 })
      .withMessage('Amount must be greater than INR 0')
      .bail()
      .custom(isValidMoney)
      .withMessage('Amount must have no more than 2 decimal places')
      .bail()
      .toFloat(),
    category
      .if((_, { req }) => !optional || hasBodyField(req, 'category'))
      .isIn(EXPENSE_CATEGORIES)
      .withMessage('Category must be one of the supported categories'),
    body('note')
      .if((_, { req }) => hasBodyField(req, 'note'))
      .isString()
      .withMessage('Note must be a string')
      .bail()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Note must be 500 characters or fewer'),
    body('date')
      .if((_, { req }) => hasBodyField(req, 'date'))
      .isISO8601({ strict: true })
      .withMessage('Date must be a valid ISO 8601 date')
      .bail()
      .toDate()
  ];
};

export const createExpenseValidators = validateExpenseFields(false);

export const updateExpenseValidators = [
  body().custom((value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Request body must be an object');
    }

    if (!['amount', 'category', 'note', 'date'].some((field) =>
      Object.hasOwn(value, field)
    )) {
      throw new Error('At least one editable expense field is required');
    }

    return true;
  }),
  ...validateExpenseFields(true)
];

export const expenseIdValidator = [
  param('id')
    .isMongoId()
    .withMessage('Expense id must be a valid MongoDB id')
];

export const listExpenseValidators = [
  query('page')
    .optional()
    .isInt({ min: 1, max: 1000000 })
    .withMessage('Page must be an integer between 1 and 1000000')
    .bail()
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be an integer between 1 and 100')
    .bail()
    .toInt(),
  query('category')
    .optional()
    .isIn(EXPENSE_CATEGORIES)
    .withMessage('Category must be one of the supported categories'),
  query('startDate')
    .optional()
    .custom(isDateOnly)
    .withMessage('Start date must use YYYY-MM-DD format')
    .bail()
    .isISO8601({ strict: true })
    .withMessage('Start date must be a valid calendar date'),
  query('endDate')
    .optional()
    .custom(isDateOnly)
    .withMessage('End date must use YYYY-MM-DD format')
    .bail()
    .isISO8601({ strict: true })
    .withMessage('End date must be a valid calendar date')
    .bail()
    .custom((endDate, { req }) => {
      if (req.query.startDate && new Date(endDate) < new Date(req.query.startDate)) {
        throw new Error('End date must be on or after start date');
      }

      return true;
    }),
  query('sortBy')
    .optional()
    .isIn(['date', 'amount'])
    .withMessage('Sort by must be date or amount'),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
];

export const summaryValidators = [
  query('month')
    .optional()
    .matches(MONTH_PATTERN)
    .withMessage('Month must use YYYY-MM format'),
  query('financialYear')
    .optional()
    .matches(FINANCIAL_YEAR_PATTERN)
    .withMessage('Financial year must use YYYY-YY format')
    .bail()
    .custom((value) => {
      const startYear = Number(value.slice(0, 4));
      const expectedEnd = String((startYear + 1) % 100).padStart(2, '0');
      return value.slice(5) === expectedEnd;
    })
    .withMessage('Financial year must run from April through March, such as 2026-27'),
  query()
    .custom((_, { req }) => {
      const hasMonth = Boolean(req.query.month);
      const hasFinancialYear = Boolean(req.query.financialYear);

      if (hasMonth === hasFinancialYear) {
        throw new Error('Provide either month or financialYear');
      }

      return true;
    })
];
