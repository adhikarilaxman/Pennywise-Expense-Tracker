import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import asyncHandler from './asyncHandler.js';
import { getJwtSecret } from '../utils/jwt.js';

const authMiddleware = asyncHandler(async (req, _res, next) => {
  const authorization = req.get('authorization');

  if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) {
    const error = new Error('Authentication required');
    error.statusCode = 401;
    throw error;
  }

  const token = authorization.replace(/^Bearer\s+/i, '');
  const secret = getJwtSecret();
  let payload;

  try {
    payload = jwt.verify(token, secret);
  } catch {
    const error = new Error('Authentication token is invalid or expired');
    error.statusCode = 401;
    throw error;
  }

  if (
    typeof payload !== 'object'
    || typeof payload.sub !== 'string'
    || !mongoose.isValidObjectId(payload.sub)
  ) {
    const error = new Error('Authentication token is invalid or expired');
    error.statusCode = 401;
    throw error;
  }

  req.userId = payload.sub;
  next();
});

export default authMiddleware;
