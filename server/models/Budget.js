import mongoose from 'mongoose';
import { EXPENSE_CATEGORIES } from './categories.js';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

const budgetSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Budget user is required']
  },
  category: {
    type: String,
    required: [true, 'Budget category is required'],
    enum: {
      values: EXPENSE_CATEGORIES,
      message: 'Budget category must be one of the supported categories'
    }
  },
  monthlyLimit: {
    type: Number,
    required: [true, 'Monthly limit is required'],
    validate: {
      validator: (limit) => limit > 0
        && Number.isFinite(limit)
        && /^\d+(?:\.\d{1,2})?$/.test(String(limit)),
      message: 'Monthly limit must be greater than INR 0 and have no more than 2 decimal places'
    }
  },
  currency: {
    type: String,
    enum: ['INR'],
    default: 'INR'
  },
  month: {
    type: String,
    required: [true, 'Budget month is required'],
    match: [MONTH_PATTERN, 'Budget month must be in YYYY-MM format']
  }
});

budgetSchema.index(
  { user: 1, category: 1, month: 1 },
  { unique: true }
);
budgetSchema.index({ user: 1, month: 1 });

const Budget = mongoose.models.Budget || mongoose.model('Budget', budgetSchema);

export default Budget;
