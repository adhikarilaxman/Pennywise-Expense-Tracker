import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import CategoryBadge from '../components/CategoryBadge.jsx';
import { EmptyState, ErrorBanner } from '../components/Feedback.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SummaryCard from '../components/SummaryCard.jsx';
import { CATEGORY_COLORS, categoryLabel } from '../data/categories.js';
import expenseService from '../services/expenseService.js';
import { getErrorMessage } from '../services/api.js';
import { formatCompactCurrency, formatCurrency } from '../utils/formatCurrency.js';
import {
  currentFinancialYear,
  currentMonth,
  financialYearOptions,
  formatShortDate
} from '../utils/format.js';

function DashboardPage() {
  const [month, setMonth] = useState(currentMonth());
  const [financialYear, setFinancialYear] = useState(currentFinancialYear());
  const [periodType, setPeriodType] = useState('month');
  const [summary, setSummary] = useState(null);
  const [recentExpenses, setRecentExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const summaryParams = periodType === 'month' ? { month } : { financialYear };
      const [periodSummary, recent] = await Promise.all([
        expenseService.summary(summaryParams),
        expenseService.list({
          page: 1,
          limit: 5,
          sortBy: 'date',
          sortOrder: 'desc'
        })
      ]);
      setSummary(periodSummary);
      setRecentExpenses(recent.expenses);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load your overview.'));
    } finally {
      setLoading(false);
    }
  }, [month, periodType, financialYear]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const chartCategories = useMemo(
    () => (summary?.categories || []).map((category, index) => ({
      ...category,
      name: categoryLabel(category.category),
      budget: category.budget ?? 0,
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length]
    })),
    [summary]
  );
  const hasBudgets = Boolean(summary?.totalBudget);
  const available = hasBudgets ? summary.totalBudget - summary.totalSpent : 0;

  return (
    <div className="page-content">
      <PageHeader
        description={`A little clarity goes a long way. Here's how your ${periodType === 'month' ? 'month' : 'financial year'} is shaping up.`}
        eyebrow="YOUR MONEY, AT A GLANCE"
        title="Good to see you."
        action={(
          <div className="summary-period-controls">
            <label className="month-picker">
              <span className="sr-only">Summary period</span>
              <select onChange={(event) => setPeriodType(event.target.value)} value={periodType}>
                <option value="month">Monthly</option>
                <option value="financialYear">Financial year</option>
              </select>
            </label>
            {periodType === 'month' ? (
              <label className="month-picker">
                <span className="sr-only">Choose month</span>
                <input
                  max={currentMonth()}
                  onChange={(event) => setMonth(event.target.value)}
                  type="month"
                  value={month}
                />
              </label>
            ) : (
              <label className="month-picker">
                <span className="sr-only">Choose financial year</span>
                <select
                  onChange={(event) => setFinancialYear(event.target.value)}
                  value={financialYear}
                >
                  {financialYearOptions().map((year) => (
                    <option key={year} value={year}>FY {year}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
        )}
      />

      <ErrorBanner message={error} onRetry={loadDashboard} />

      <section aria-label="Period totals" className="summary-grid">
        <SummaryCard
          detail="Across all categories"
          icon="↗"
          label={periodType === 'month' ? 'Spent this month' : 'Spent this financial year'}
          tone="violet"
          value={loading ? '—' : formatCurrency(summary?.totalSpent || 0)}
        />
        <SummaryCard
          detail="Your planned spending"
          icon="◎"
          label={periodType === 'month' ? 'Monthly budgets' : 'Financial year budgets'}
          tone="mint"
          value={loading ? '—' : formatCurrency(summary?.totalBudget || 0)}
        />
        <SummaryCard
          detail={!hasBudgets
            ? 'Set a budget to track what remains'
            : available < 0
              ? 'You are over your total budget'
              : 'Still available to spend'}
          icon="⌁"
          label="Budget remaining"
          tone={available < 0 ? 'peach' : 'blue'}
          value={loading ? '—' : formatCurrency(available)}
        />
      </section>

      <section className="dashboard-charts">
        <article className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">WHERE IT GOES</p>
              <h2>Spending by category</h2>
            </div>
            <Link className="subtle-link" to="/expenses">See transactions <span aria-hidden="true">→</span></Link>
          </div>
          {loading ? (
            <div className="chart-placeholder"><span className="spinner" />Loading your spending</div>
          ) : chartCategories.some((item) => item.spent > 0) ? (
            <div className="pie-chart-wrap">
              <ResponsiveContainer height="100%" width="100%">
                <PieChart>
                  <Pie
                    cx="50%"
                    cy="48%"
                    data={chartCategories.filter((item) => item.spent > 0)}
                    dataKey="spent"
                    innerRadius={66}
                    outerRadius={100}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {chartCategories.filter((item) => item.spent > 0).map((item) => (
                      <Cell fill={item.color} key={item.category} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                  <Legend align="center" iconType="circle" verticalAlign="bottom" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              message="Once you add expenses, your category breakdown will show up here."
              title="No spending to chart yet"
            />
          )}
        </article>

        <article className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">PLAN VS. ACTUAL</p>
              <h2>Budgets and spending</h2>
            </div>
            <Link className="subtle-link" to="/budgets">Manage budgets <span aria-hidden="true">→</span></Link>
          </div>
          {loading ? (
            <div className="chart-placeholder"><span className="spinner" />Loading your budget</div>
          ) : chartCategories.length ? (
            <div className="bar-chart-wrap">
              <ResponsiveContainer height="100%" width="100%">
                <BarChart data={chartCategories} margin={{ top: 8, right: 4, left: -18, bottom: 4 }}>
                  <CartesianGrid stroke="#edf0f5" strokeDasharray="3 3" vertical={false} />
                  <XAxis axisLine={false} dataKey="name" tick={{ fill: '#8b94a5', fontSize: 11 }} tickLine={false} />
                  <YAxis
                    axisLine={false}
                    tick={{ fill: '#8b94a5', fontSize: 11 }}
                    tickFormatter={formatCompactCurrency}
                    tickLine={false}
                  />
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                  <Legend iconType="circle" />
                  <Bar dataKey="spent" fill="#6c73e8" name="Spent" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="budget" fill="#b9e8dd" name="Budget" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              action={<Link className="button button-quiet" to="/budgets">Set a budget</Link>}
              message={`Set a category budget to compare your plan with actual spending${periodType === 'month' ? ' this month' : ' this financial year'}.`}
              title="No budgets yet"
            />
          )}
        </article>
      </section>

      <section className="panel recent-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">LATEST ACTIVITY</p>
            <h2>Recent transactions</h2>
          </div>
          <Link className="subtle-link" to="/expenses">View all <span aria-hidden="true">→</span></Link>
        </div>
        {loading ? (
          <div className="list-loading"><span className="spinner" />Loading transactions</div>
        ) : recentExpenses.length ? (
          <div className="recent-list">
            {recentExpenses.map((expense) => (
              <div className="recent-row" key={expense._id}>
                <span className={`expense-glyph glyph-${expense.category}`}>
                  {categoryLabel(expense.category).charAt(0)}
                </span>
                <div className="recent-description">
                  <strong>{expense.note || categoryLabel(expense.category)}</strong>
                  <span><CategoryBadge category={expense.category} /> <span className="date-separator">·</span> {formatShortDate(expense.date)}</span>
                </div>
                <strong className="recent-amount">−{formatCurrency(expense.amount)}</strong>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            action={<Link className="button button-primary" to="/expenses?new=1">Add your first expense</Link>}
            message="Add your first transaction to start understanding your spending."
            title="Your story starts with one expense"
          />
        )}
      </section>
    </div>
  );
}

export default DashboardPage;
