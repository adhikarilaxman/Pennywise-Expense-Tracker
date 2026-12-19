import api from './api.js';

const authService = {
  async login(credentials) {
    const response = await api.post('/auth/login', credentials);
    return response.data.data;
  },

  async register(details) {
    const response = await api.post('/auth/register', details);
    return response.data.data;
  },

  async me() {
    const response = await api.get('/auth/me');
    return response.data.data.user;
  }
};

export default authService;
