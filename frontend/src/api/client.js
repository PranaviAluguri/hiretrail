import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 30000, // free-tier servers can take a while to wake up
});

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('ht_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const isAuthCall = err.config?.url?.includes('/auth/');
    if (err.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem('ht_token');
      localStorage.removeItem('ht_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const errMsg = (err, fallback) => err.response?.data?.error || fallback;
export default api;
