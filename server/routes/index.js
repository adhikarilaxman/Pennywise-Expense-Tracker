import { Router } from 'express';
import budgetRoutes from './budgetRoutes.js';
import expenseRoutes from './expenseRoutes.js';
import healthRoutes from './healthRoutes.js';
import summaryRoutes from './summaryRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/budgets', budgetRoutes);
router.use('/expenses', expenseRoutes);
router.use('/summary', summaryRoutes);

export default router;
