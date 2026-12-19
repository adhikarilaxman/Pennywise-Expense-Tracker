import Budget from '../models/Budget.js';

export const listBudgets = async (req, res) => {
  const budgets = await Budget.find({
    user: req.userId,
    month: req.query.month
  })
    .sort({ category: 1 })
    .lean();

  res.status(200).json({
    success: true,
    message: 'Budgets retrieved',
    data: { budgets }
  });
};

export const saveBudget = async (req, res) => {
  const { category, monthlyLimit, month } = req.body;
  const budget = await Budget.findOneAndUpdate(
    { user: req.userId, category, month },
    { $set: { user: req.userId, category, monthlyLimit, month } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({
    success: true,
    message: 'Budget saved',
    data: { budget }
  });
};

export const deleteBudget = async (req, res) => {
  const budget = await Budget.findOneAndDelete({
    _id: req.params.id,
    user: req.userId
  });

  if (!budget) {
    const error = new Error('Budget not found');
    error.statusCode = 404;
    throw error;
  }

  res.status(200).json({
    success: true,
    message: 'Budget deleted'
  });
};
