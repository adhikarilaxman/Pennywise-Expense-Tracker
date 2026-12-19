import { Router } from 'express';
import {
  login,
  me,
  register
} from '../controllers/authController.js';
import asyncHandler from '../middleware/asyncHandler.js';
import authMiddleware from '../middleware/authMiddleware.js';
import {
  loginValidators,
  registerValidators
} from '../middleware/authValidators.js';
import validateRequest from '../middleware/validateRequest.js';

const router = Router();

router.post(
  '/register',
  registerValidators,
  validateRequest,
  asyncHandler(register)
);
router.post(
  '/login',
  loginValidators,
  validateRequest,
  asyncHandler(login)
);
router.get('/me', authMiddleware, asyncHandler(me));

export default router;
