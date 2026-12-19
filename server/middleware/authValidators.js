import { body } from 'express-validator';

const normalizeEmail = (field) => field
  .isString()
  .withMessage('Email must be a string')
  .bail()
  .trim()
  .toLowerCase()
  .isEmail()
  .withMessage('Email must be a valid email address');

const validatePassword = (field, { requireStrength = false } = {}) => {
  const password = field
    .isString()
    .withMessage('Password must be a string')
    .bail()
    .notEmpty()
    .withMessage('Password is required')
    .bail();

  if (requireStrength) {
    password
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters');
  }

  return password
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 UTF-8 bytes');
};

export const registerValidators = [
  body('name')
    .isString()
    .withMessage('Name must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .bail()
    .isLength({ max: 80 })
    .withMessage('Name must be 80 characters or fewer'),
  normalizeEmail(body('email')),
  validatePassword(body('password'), { requireStrength: true })
];

export const loginValidators = [
  normalizeEmail(body('email')),
  validatePassword(body('password'))
];
