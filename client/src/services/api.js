import axios from 'axios';
import { resolveApiBaseUrl } from './apiBaseUrl.js';

export const TOKEN_KEY = 'pennywise-token';

const baseURL = resolveApiBaseUrl({
  apiUrl: import.meta.env.VITE_API_URL,
  isDevelopment: import.meta.env.DEV,
  isProduction: import.meta.env.PROD
});

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isCredentialRequest = /\/auth\/(login|register)$/.test(url);

    if (
      error.response?.status === 401
      && !isCredentialRequest
      && localStorage.getItem(TOKEN_KEY)
    ) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:expired'));
    }

    return Promise.reject(error);
  }
);

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => (
  error.response?.data?.message || error.message || fallback
);

export default api;
