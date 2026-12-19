import { body, param, query } from 'express-validator';
import { EXPENSE_CATEGORIES } from '../models/categories.js';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export const listBudgetValidators = [
  query('month')
    .matches(MONTH_PATTERN)
    .withMessage('Month must use YYYY-MM format')
];

export const saveBudgetValidators = [
  body('category')
    .isIn(EXPENSE_CATEGORIES)
    .withMessage('Category must be one of the supported categories'),
  body('monthlyLimit')
    .isFloat({ gt: 0 })
    .withMessage('Monthly limit must be greater than INR 0')
    .bail()
    .custom((value) => /^\d+(?:\.\d{1,2})?$/.test(String(value)))
    .withMessage('Monthly limit must have no more than 2 decimal places')
    .bail()
    .toFloat(),
  body('month')
    .matches(MONTH_PATTERN)
    .withMessage('Month must use YYYY-MM format')
];

export const budgetIdValidator = [
  param('id')
    .isMongoId()
    .withMessage('Budget id must be a valid MongoDB id')
];
