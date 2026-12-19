import Expense from '../models/Expense.js';
import { getIstDateBounds } from '../utils/dateRanges.js';

const getExpenseOrThrow = async (id, userId) => {
  const expense = await Expense.findOne({ _id: id, user: userId });

  if (!expense) {
    const error = new Error('Expense not found');
    error.statusCode = 404;
    throw error;
  }

  return expense;
};

export const listExpenses = async (req, res) => {
  const page = req.query.page || 1;
  const limit = req.query.limit || 20;
  const filter = { user: req.userId };

  if (req.query.category) {
    filter.category = req.query.category;
  }

  if (req.query.startDate || req.query.endDate) {
    const dateBounds = getIstDateBounds(req.query.startDate, req.query.endDate);
    filter.date = {};

    if (dateBounds.start) {
      filter.date.$gte = dateBounds.start;
    }

    if (dateBounds.end) {
      filter.date.$lt = dateBounds.end;
    }
  }

  const sortBy = req.query.sortBy || 'date';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
  const sort = { [sortBy]: sortOrder, _id: sortOrder };
  const skip = (page - 1) * limit;
  const [expenses, total] = await Promise.all([
    Expense.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Expense.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    message: 'Expenses retrieved',
    data: {
      expenses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  });
};

export const createExpense = async (req, res) => {
  const { amount, category, note, date } = req.body;
  const expense = await Expense.create({
    user: req.userId,
    amount,
    category,
    note,
    date
  });

  res.status(201).json({
    success: true,
    message: 'Expense created',
    data: { expense }
  });
};

export const getExpense = async (req, res) => {
  const expense = await getExpenseOrThrow(req.params.id, req.userId);

  res.status(200).json({
    success: true,
    message: 'Expense retrieved',
    data: { expense }
  });
};

export const updateExpense = async (req, res) => {
  const updates = {};
  for (const field of ['amount', 'category', 'note', 'date']) {
    if (Object.hasOwn(req.body, field)) {
      updates[field] = req.body[field];
    }
  }

  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!expense) {
    const error = new Error('Expense not found');
    error.statusCode = 404;
    throw error;
  }

  res.status(200).json({
    success: true,
    message: 'Expense updated',
    data: { expense }
  });
};

export const deleteExpense = async (req, res) => {
  const expense = await Expense.findOneAndDelete({
    _id: req.params.id,
    user: req.userId
  });

  if (!expense) {
    const error = new Error('Expense not found');
    error.statusCode = 404;
    throw error;
  }

  res.status(200).json({
    success: true,
    message: 'Expense deleted'
  });
};
