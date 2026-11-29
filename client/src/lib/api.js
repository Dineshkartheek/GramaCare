import axios from 'axios';

const api = axios.create({
  // Same-origin by default: Vite proxies /api in dev, Express serves it in production.
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

// Attach the JWT to every request when a session exists.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gramacare.token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turn every failure into a predictable, friendly object for the UI.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;
    const friendly =
      data?.error?.message ||
      (error.code === 'ECONNABORTED' ? 'The server is taking too long. Please try again.' : null) ||
      (!error.response ? 'Cannot reach the server. Check your internet connection.' : 'Something went wrong.');

    return Promise.reject({
      message: friendly,
      code: data?.error?.code || 'NETWORK_ERROR',
      status: error.response?.status || 0,
      details: data?.error?.details || [],
    });
  },
);

export default api;
