import { Router } from 'express';
import {
  createExpense,
  deleteExpense,
  getExpense,
  listExpenses,
  updateExpense
} from '../controllers/expenseController.js';
import asyncHandler from '../middleware/asyncHandler.js';
import authMiddleware from '../middleware/authMiddleware.js';
import {
  createExpenseValidators,
  expenseIdValidator,
  listExpenseValidators,
  updateExpenseValidators
} from '../middleware/expenseValidators.js';
import validateRequest from '../middleware/validateRequest.js';

const router = Router();

router.use(authMiddleware);
router.route('/')
  .get(listExpenseValidators, validateRequest, asyncHandler(listExpenses))
  .post(createExpenseValidators, validateRequest, asyncHandler(createExpense));
router.route('/:id')
  .get(expenseIdValidator, validateRequest, asyncHandler(getExpense))
  .patch(
    expenseIdValidator,
    updateExpenseValidators,
    validateRequest,
    asyncHandler(updateExpense)
  )
  .delete(expenseIdValidator, validateRequest, asyncHandler(deleteExpense));

export default router;
