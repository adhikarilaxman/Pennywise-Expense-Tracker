import mongoose from 'mongoose';
import Budget from '../models/Budget.js';
import Expense from '../models/Expense.js';
import { EXPENSE_CATEGORIES } from '../models/categories.js';
import {
  getFinancialYearBounds,
  getFinancialYearMonths,
  getIstMonthBounds
} from '../utils/dateRanges.js';

export const getMonthlySummary = async (req, res) => {
  const { month, financialYear } = req.query;
  const isFinancialYear = Boolean(financialYear);
  const periodBounds = isFinancialYear
    ? getFinancialYearBounds(financialYear)
    : getIstMonthBounds(month);
  const budgetMonths = isFinancialYear
    ? getFinancialYearMonths(financialYear)
    : [month];
  const userId = new mongoose.Types.ObjectId(req.userId);

  const [expenseTotals, budgets] = await Promise.all([
    Expense.aggregate([
      {
        $match: {
          user: userId,
          date: { $gte: periodBounds.start, $lt: periodBounds.end }
        }
      },
      {
        $group: {
          _id: '$category',
          spent: { $sum: '$amount' }
        }
      }
    ]),
    Budget.find({ user: userId, month: { $in: budgetMonths } })
      .select('category monthlyLimit')
      .lean()
  ]);

  const spentByCategory = new Map(
    expenseTotals.map(({ _id, spent }) => [_id, spent])
  );
  const budgetByCategory = new Map();
  for (const { category, monthlyLimit } of budgets) {
    budgetByCategory.set(
      category,
      (budgetByCategory.get(category) || 0) + monthlyLimit
    );
  }
  const categories = EXPENSE_CATEGORIES
    .filter((category) =>
      spentByCategory.has(category) || budgetByCategory.has(category)
    )
    .map((category) => {
      const spent = spentByCategory.get(category) || 0;
      const budget = budgetByCategory.get(category) ?? null;
      const percentUsed = budget === null || budget <= 0
        ? null
        : Math.round((spent / budget) * 10000) / 100;

      return {
        category,
        spent,
        budget,
        remaining: budget === null ? null : budget - spent,
        percentUsed
      };
    });

  res.status(200).json({
    success: true,
    message: 'Summary retrieved',
    data: {
      period: isFinancialYear ? 'financialYear' : 'month',
      ...(isFinancialYear ? { financialYear } : { month }),
      totalSpent: expenseTotals.reduce((total, { spent }) => total + spent, 0),
      totalBudget: budgets.reduce((total, { monthlyLimit }) => total + monthlyLimit, 0),
      categories
    }
  });
};
