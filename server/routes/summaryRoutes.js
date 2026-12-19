import { Router } from 'express';
import { getMonthlySummary } from '../controllers/summaryController.js';
import asyncHandler from '../middleware/asyncHandler.js';
import authMiddleware from '../middleware/authMiddleware.js';
import { summaryValidators } from '../middleware/expenseValidators.js';
import validateRequest from '../middleware/validateRequest.js';

const router = Router();

router.get(
  '/',
  authMiddleware,
  summaryValidators,
  validateRequest,
  asyncHandler(getMonthlySummary)
);

export default router;
