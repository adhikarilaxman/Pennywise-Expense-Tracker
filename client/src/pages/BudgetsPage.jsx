import { useCallback, useEffect, useState } from 'react';
import { EmptyState, ErrorBanner } from '../components/Feedback.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { CATEGORIES, categoryLabel, CATEGORY_COLORS } from '../data/categories.js';
import budgetService from '../services/budgetService.js';
import expenseService from '../services/expenseService.js';
import { getErrorMessage } from '../services/api.js';
import { currentMonth } from '../utils/format.js';
import { currencySymbol, formatCurrency } from '../utils/formatCurrency.js';

function BudgetsPage() {
  const [month, setMonth] = useState(currentMonth());
  const [budgets, setBudgets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [category, setCategory] = useState('groceries');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [formError, setFormError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadBudgets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [budgetList, monthSummary] = await Promise.all([
        budgetService.list(month),
        expenseService.summary({ month })
      ]);
      setBudgets(budgetList);
      setSummary(monthSummary);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load your budgets.'));
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  useEffect(() => {
    const existing = budgets.find((budget) => budget.category === category);
    setMonthlyLimit(existing ? String(existing.monthlyLimit) : '');
  }, [budgets, category]);

  const submitBudget = async (event) => {
    event.preventDefault();
    setFormError('');
    const amount = Number(monthlyLimit);

    if (
      !/^\d+(?:\.\d{1,2})?$/.test(monthlyLimit)
      || !Number.isFinite(amount)
      || amount <= 0
    ) {
      setFormError('Enter a positive monthly limit with no more than 2 decimal places.');
      return;
    }

    setSaving(true);
    try {
      await budgetService.save({ category, monthlyLimit: amount, month });
      setMonthlyLimit('');
      await loadBudgets();
    } catch (requestError) {
      setFormError(getErrorMessage(requestError, 'Could not save this budget.'));
    } finally {
      setSaving(false);
    }
  };

  const removeBudget = async (budget) => {
    try {
      await budgetService.remove(budget._id);
      await loadBudgets();
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not remove this budget.'));
    }
  };

  const spentByCategory = new Map(
    (summary?.categories || []).map((item) => [item.category, item.spent])
  );
  const selectedBudget = budgets.find((budget) => budget.category === category);

  const selectCategory = (event) => {
    const nextCategory = event.target.value;
    setCategory(nextCategory);
    const existing = budgets.find((budget) => budget.category === nextCategory);
    setMonthlyLimit(existing ? String(existing.monthlyLimit) : '');
  };

  return (
    <div className="page-content">
      <PageHeader
        action={(
          <label className="month-picker">
            <span className="sr-only">Choose budget month</span>
            <input onChange={(event) => setMonth(event.target.value)} type="month" value={month} />
          </label>
        )}
        description="Give each category a thoughtful limit and keep your month in balance."
        eyebrow="PLAN AHEAD"
        title="Monthly budgets"
      />
      <ErrorBanner message={error} onRetry={loadBudgets} />

      <section className="budget-layout">
        <article className="panel budget-form-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">SET A LIMIT</p>
              <h2>{selectedBudget ? 'Update category budget' : 'Create a category budget'}</h2>
            </div>
            <span className="panel-symbol">＋</span>
          </div>
          {formError && <div className="error-banner" role="alert">{formError}</div>}
          <form className="budget-form" onSubmit={submitBudget}>
            <label className="field">
              <span>Category</span>
              <select
                id="budget-category"
                onChange={selectCategory}
                value={category}
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {categoryLabel(item)}{budgets.some((budget) => budget.category === item) ? ' · budget set' : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Monthly limit</span>
              <div className="input-prefix">
                <span>{currencySymbol}</span>
                <input
                  inputMode="decimal"
                  onChange={(event) => setMonthlyLimit(event.target.value)}
                  pattern="[0-9]+([.][0-9]{1,2})?"
                  placeholder="e.g. 12500.00"
                  required
                  type="text"
                  value={monthlyLimit}
                />
              </div>
            </label>
            <button className="button button-primary full-width" disabled={saving} type="submit">
              {saving ? 'Saving budget…' : selectedBudget ? 'Update budget' : 'Add budget'}
            </button>
          </form>
          <div className="budget-tip">
            <span aria-hidden="true">✦</span>
            <p>Budgets are flexible. Adjust them whenever your priorities change.</p>
          </div>
        </article>

        <article className="panel budget-list-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">YOUR PLAN</p>
              <h2>Category limits</h2>
            </div>
            <span className="budget-count">{budgets.length} {budgets.length === 1 ? 'budget' : 'budgets'}</span>
          </div>
          {loading ? (
            <div className="list-loading"><span className="spinner" />Loading budgets</div>
          ) : budgets.length ? (
            <div className="budget-list">
              {budgets.map((budget, index) => {
                const spent = spentByCategory.get(budget.category) || 0;
                const percent = Math.min((spent / budget.monthlyLimit) * 100, 100);
                const over = spent > budget.monthlyLimit;
                return (
                  <div className="budget-row" key={budget._id}>
                    <div className="budget-row-top">
                      <span className="budget-category-icon" style={{ '--category-color': CATEGORY_COLORS[index % CATEGORY_COLORS.length] }}>
                        {categoryLabel(budget.category).charAt(0)}
                      </span>
                      <div className="budget-category-name">
                        <strong>{categoryLabel(budget.category)}</strong>
                        <span>{formatCurrency(spent)} spent</span>
                      </div>
                      <div className="budget-limit">
                        <strong>{formatCurrency(budget.monthlyLimit)}</strong>
                        <span>monthly limit</span>
                      </div>
                      <button
                        aria-label={`Edit ${categoryLabel(budget.category)} budget`}
                        className="icon-button"
                        onClick={() => {
                          setCategory(budget.category);
                          setMonthlyLimit(String(budget.monthlyLimit));
                          document.getElementById('budget-category')?.focus();
                        }}
                        type="button"
                      >✎</button>
                      <button
                        aria-label={`Remove ${categoryLabel(budget.category)} budget`}
                        className="icon-button danger-hover"
                        onClick={() => removeBudget(budget)}
                        type="button"
                      >×</button>
                    </div>
                    <div aria-label={`${Math.round((spent / budget.monthlyLimit) * 100)} percent used`} className="progress-track" role="progressbar" aria-valuemax="100" aria-valuemin="0" aria-valuenow={Math.min(Math.round((spent / budget.monthlyLimit) * 100), 100)}>
                      <span className={over ? 'progress-fill over' : 'progress-fill'} style={{ width: `${percent}%` }} />
                    </div>
                    <span className={over ? 'budget-status over-text' : 'budget-status'}>
                      {over
                        ? `${formatCurrency(spent - budget.monthlyLimit)} over budget`
                        : `${formatCurrency(budget.monthlyLimit - spent)} left`}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              message="Set a limit for the categories that matter to your month."
              title="No budgets set yet"
            />
          )}
        </article>
      </section>
    </div>
  );
}

export default BudgetsPage;
