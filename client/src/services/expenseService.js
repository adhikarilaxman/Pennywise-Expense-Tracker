import api from './api.js';

const expenseService = {
  async list(params) {
    const response = await api.get('/expenses', { params });
    return response.data.data;
  },

  async get(id) {
    const response = await api.get(`/expenses/${id}`);
    return response.data.data.expense;
  },

  async create(expense) {
    const response = await api.post('/expenses', expense);
    return response.data.data.expense;
  },

  async update(id, expense) {
    const response = await api.patch(`/expenses/${id}`, expense);
    return response.data.data.expense;
  },

  async remove(id) {
    await api.delete(`/expenses/${id}`);
  },

  async summary(params) {
    const response = await api.get('/summary', { params });
    return response.data.data;
  }
};

export default expenseService;
