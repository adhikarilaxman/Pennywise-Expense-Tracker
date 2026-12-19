import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import CategoryBadge from '../components/CategoryBadge.jsx';
import ExpenseModal from '../components/ExpenseModal.jsx';
import { EmptyState, ErrorBanner } from '../components/Feedback.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { CATEGORIES, categoryLabel } from '../data/categories.js';
import expenseService from '../services/expenseService.js';
import { getErrorMessage } from '../services/api.js';
import { formatCurrency } from '../utils/formatCurrency.js';
import { formatShortDate } from '../utils/format.js';

function ExpensesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    category: '',
    startDate: '',
    endDate: '',
    sortBy: 'date',
    sortOrder: 'desc'
  });
  const [expenses, setExpenses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalExpense, setModalExpense] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await expenseService.list({
        ...filters,
        page,
        limit: 10,
        category: filters.category || undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined
      });
      setExpenses(result.expenses);
      setPagination(result.pagination);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load your transactions.'));
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setModalExpense(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const applyFilters = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const [sortBy, sortOrder] = formData.get('sort').split('-');
    setFilters({
      category: formData.get('category'),
      startDate: formData.get('startDate'),
      endDate: formData.get('endDate'),
      sortBy,
      sortOrder
    });
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({ category: '', startDate: '', endDate: '', sortBy: 'date', sortOrder: 'desc' });
    setPage(1);
  };

  const openNewExpense = () => {
    setModalExpense(null);
    setModalOpen(true);
  };

  const openEditExpense = (expense) => {
    setModalExpense(expense);
    setModalOpen(true);
  };

  const deleteExpense = async (expense) => {
    if (!window.confirm(`Delete "${expense.note || categoryLabel(expense.category)}"?`)) return;
    try {
      await expenseService.remove(expense._id);
      if (expenses.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadExpenses();
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not delete this expense.'));
    }
  };

  const saveExpense = async () => {
    setModalOpen(false);
    await loadExpenses();
  };

  return (
    <div className="page-content">
      <PageHeader
        action={<button className="button button-primary" onClick={openNewExpense} type="button"><span aria-hidden="true">＋</span> Add expense</button>}
        description="Every transaction, all in one place."
        eyebrow="YOUR ACTIVITY"
        title="Transactions"
      />
      <ErrorBanner message={error} onRetry={loadExpenses} />

      <form
        className="panel filters-panel"
        key={`${filters.category}-${filters.startDate}-${filters.endDate}-${filters.sortBy}-${filters.sortOrder}`}
        onSubmit={applyFilters}
      >
        <div className="filter-field">
          <label htmlFor="filter-category">Category</label>
          <select defaultValue={filters.category} id="filter-category" name="category">
            <option value="">All categories</option>
            {CATEGORIES.map((category) => <option key={category} value={category}>{categoryLabel(category)}</option>)}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="filter-start">From</label>
          <input defaultValue={filters.startDate} id="filter-start" name="startDate" type="date" />
        </div>
        <div className="filter-field">
          <label htmlFor="filter-end">To</label>
          <input defaultValue={filters.endDate} id="filter-end" name="endDate" type="date" />
        </div>
        <div className="filter-field">
          <label htmlFor="filter-sort">Sort by</label>
          <select defaultValue={`${filters.sortBy}-${filters.sortOrder}`} id="filter-sort" name="sort">
            <option value="date-desc">Newest first</option>
            <option value="date-asc">Oldest first</option>
            <option value="amount-desc">Amount: high to low</option>
            <option value="amount-asc">Amount: low to high</option>
          </select>
        </div>
        <div className="filter-actions">
          <button className="button button-quiet" onClick={clearFilters} type="button">Reset</button>
          <button className="button button-dark" type="submit">Apply filters</button>
        </div>
      </form>

      <section className="panel expenses-panel">
        <div className="table-heading">
          <div>
            <h2>All transactions</h2>
            <span>{pagination.total} {pagination.total === 1 ? 'transaction' : 'transactions'}</span>
          </div>
          <span className="table-month">Sorted by {filters.sortBy}, {filters.sortOrder === 'desc' ? 'descending' : 'ascending'}</span>
        </div>
        {loading ? (
          <div className="list-loading"><span className="spinner" />Loading transactions</div>
        ) : expenses.length ? (
          <>
            <div className="table-scroll">
              <table className="expense-table">
                <thead>
                  <tr><th>Description</th><th>Category</th><th>Date</th><th className="align-right">Amount</th><th><span className="sr-only">Actions</span></th></tr>
                </thead>
                <tbody>
                  {expenses.map((expense) => (
                    <tr key={expense._id}>
                      <td>
                        <div className="table-description">
                          <span className={`expense-glyph glyph-${expense.category}`}>{categoryLabel(expense.category).charAt(0)}</span>
                          <span><strong>{expense.note || categoryLabel(expense.category)}</strong><small>{expense.note ? categoryLabel(expense.category) : 'Expense'}</small></span>
                        </div>
                      </td>
                      <td><CategoryBadge category={expense.category} /></td>
                      <td className="muted-cell">{formatShortDate(expense.date)}</td>
                      <td className="align-right amount-cell">−{formatCurrency(expense.amount)}</td>
                      <td>
                        <div className="row-actions">
                          <button aria-label={`Edit ${expense.note || 'expense'}`} className="icon-button" onClick={() => openEditExpense(expense)} type="button">✎</button>
                          <button aria-label={`Delete ${expense.note || 'expense'}`} className="icon-button danger-hover" onClick={() => deleteExpense(expense)} type="button">×</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>Page {pagination.page} of {Math.max(pagination.totalPages, 1)}</span>
              <div>
                <button
                  className="button button-page"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => current - 1)}
                  type="button"
                >← Previous</button>
                <button
                  className="button button-page"
                  disabled={page >= pagination.totalPages || loading}
                  onClick={() => setPage((current) => current + 1)}
                  type="button"
                >Next →</button>
              </div>
            </div>
          </>
        ) : (
          <EmptyState
            action={<button className="button button-primary" onClick={openNewExpense} type="button">Add an expense</button>}
            message={filters.category || filters.startDate || filters.endDate
              ? 'Try adjusting your filters, or add a new transaction.'
              : 'Your transactions will appear here once you add one.'}
            title="No transactions found"
          />
        )}
      </section>

      {modalOpen && (
        <ExpenseModal
          expense={modalExpense}
          onClose={() => setModalOpen(false)}
          onSaved={saveExpense}
        />
      )}
    </div>
  );
}

export default ExpensesPage;
