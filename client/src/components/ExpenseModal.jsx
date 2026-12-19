import { useEffect, useState } from 'react';
import { CATEGORIES, categoryLabel } from '../data/categories.js';
import { getErrorMessage } from '../services/api.js';
import expenseService from '../services/expenseService.js';
import { currencySymbol } from '../utils/formatCurrency.js';
import { dateInputValue } from '../utils/format.js';

function ExpenseModal({ expense, onClose, onSaved }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [values, setValues] = useState({
    amount: expense?.amount ?? '',
    category: expense?.category ?? 'groceries',
    date: expense?.date ? dateInputValue(expense.date) : dateInputValue(),
    note: expense?.note ?? ''
  });

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const updateValue = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    const validationErrors = {};
    if (
      !/^\d+(?:\.\d{1,2})?$/.test(values.amount)
      || !Number.isFinite(Number(values.amount))
      || Number(values.amount) <= 0
    ) {
      validationErrors.amount = 'Enter a positive amount with no more than 2 decimal places.';
    }
    if (!values.category) validationErrors.category = 'Choose a category.';
    if (!values.date) validationErrors.date = 'Choose a date.';
    if (values.note.length > 500) validationErrors.note = 'Keep notes under 500 characters.';
    if (Object.keys(validationErrors).length) {
      setFieldErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    const payload = {
      amount: Number(values.amount),
      category: values.category,
      date: values.date,
      note: values.note.trim()
    };

    try {
      if (expense) {
        await expenseService.update(expense._id, payload);
      } else {
        await expenseService.create(payload);
      }
      await onSaved();
    } catch (requestError) {
      const serverErrors = requestError.response?.data?.errors || [];
      setFieldErrors(Object.fromEntries(
        serverErrors
          .filter(({ field }) => ['amount', 'category', 'date', 'note'].includes(field))
          .map(({ field, message }) => [field, message])
      ));
      setError(getErrorMessage(requestError, 'Could not save this expense.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        aria-labelledby="expense-modal-title"
        aria-modal="true"
        className="modal-card"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">{expense ? 'UPDATE TRANSACTION' : 'NEW TRANSACTION'}</p>
            <h2 id="expense-modal-title">{expense ? 'Edit expense' : 'Add an expense'}</h2>
          </div>
          <button aria-label="Close dialog" className="icon-button" onClick={onClose} type="button">×</button>
        </div>
        {error && <div className="error-banner" role="alert">{error}</div>}
        <form className="expense-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Amount</span>
            <div className="input-prefix">
              <span>{currencySymbol}</span>
              <input
                autoFocus
                inputMode="decimal"
                name="amount"
                onChange={updateValue}
                pattern="[0-9]+([.][0-9]{1,2})?"
                placeholder="e.g. 1250.00"
                required
                type="text"
                value={values.amount}
              />
            </div>
            {fieldErrors.amount && <small className="input-error">{fieldErrors.amount}</small>}
          </label>
          <div className="form-grid">
            <label className="field">
              <span>Category</span>
              <select name="category" onChange={updateValue} value={values.category}>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>{categoryLabel(category)}</option>
                ))}
              </select>
              {fieldErrors.category && <small className="input-error">{fieldErrors.category}</small>}
            </label>
            <label className="field">
              <span>Date</span>
              <input name="date" onChange={updateValue} required type="date" value={values.date} />
              {fieldErrors.date && <small className="input-error">{fieldErrors.date}</small>}
            </label>
          </div>
          <label className="field">
            <span>Note <span className="optional-label">Optional</span></span>
            <textarea
              maxLength="500"
              name="note"
              onChange={updateValue}
              placeholder="What was this expense for?"
              rows="3"
              value={values.note}
            />
            {fieldErrors.note && <small className="input-error">{fieldErrors.note}</small>}
          </label>
          <div className="modal-actions">
            <button className="button button-quiet" onClick={onClose} type="button">Cancel</button>
            <button className="button button-primary" disabled={submitting} type="submit">
              {submitting ? 'Saving…' : expense ? 'Save changes' : 'Add expense'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default ExpenseModal;
