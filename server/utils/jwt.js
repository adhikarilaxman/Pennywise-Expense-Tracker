import jwt from 'jsonwebtoken';

export const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  return process.env.JWT_SECRET;
};

export const createAuthToken = (userId) => jwt.sign(
  {},
  getJwtSecret(),
  { subject: userId.toString(), expiresIn: '7d' }
);
