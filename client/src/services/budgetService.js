import api from './api.js';

const budgetService = {
  async list(month) {
    const response = await api.get('/budgets', { params: { month } });
    return response.data.data.budgets;
  },

  async save(budget) {
    const response = await api.put('/budgets', budget);
    return response.data.data.budget;
  },

  async remove(id) {
    await api.delete(`/budgets/${id}`);
  }
};

export default budgetService;
