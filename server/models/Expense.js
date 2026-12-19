import mongoose from 'mongoose';
import { EXPENSE_CATEGORIES } from './categories.js';

const expenseSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Expense user is required']
  },
  amount: {
    type: Number,
    required: [true, 'Expense amount is required'],
    validate: {
      validator: (amount) => amount > 0
        && Number.isFinite(amount)
        && /^\d+(?:\.\d{1,2})?$/.test(String(amount)),
      message: 'Expense amount must be greater than INR 0 and have no more than 2 decimal places'
    }
  },
  currency: {
    type: String,
    enum: ['INR'],
    default: 'INR'
  },
  category: {
    type: String,
    required: [true, 'Expense category is required'],
    enum: {
      values: EXPENSE_CATEGORIES,
      message: 'Expense category must be one of the supported categories'
    }
  },
  note: {
    type: String,
    trim: true,
    default: ''
  },
  date: {
    type: Date,
    required: [true, 'Expense date is required'],
    default: Date.now
  }
}, {
  timestamps: true
});

expenseSchema.index({ user: 1, date: -1 });
expenseSchema.index({ user: 1, category: 1, date: -1 });

const Expense = mongoose.models.Expense || mongoose.model('Expense', expenseSchema);

export default Expense;
