import { Router } from 'express';
import {
  deleteBudget,
  listBudgets,
  saveBudget
} from '../controllers/budgetController.js';
import asyncHandler from '../middleware/asyncHandler.js';
import authMiddleware from '../middleware/authMiddleware.js';
import {
  budgetIdValidator,
  listBudgetValidators,
  saveBudgetValidators
} from '../middleware/budgetValidators.js';
import validateRequest from '../middleware/validateRequest.js';

const router = Router();

router.use(authMiddleware);
router.get('/', listBudgetValidators, validateRequest, asyncHandler(listBudgets));
router.put('/', saveBudgetValidators, validateRequest, asyncHandler(saveBudget));
router.delete(
  '/:id',
  budgetIdValidator,
  validateRequest,
  asyncHandler(deleteBudget)
);

export default router;
