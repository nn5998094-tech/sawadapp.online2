import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('sawad_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const authAPI = {
  login: data => api.post('/auth/login', data),
  register: data => api.post('/auth/register', data)
};
export const productAPI = {
  list: () => api.get('/products'),
  create: data => api.post('/products', data)
};
export const orderAPI = {
  list: () => api.get('/orders'),
  create: data => api.post('/orders', data)
};
export default api;
