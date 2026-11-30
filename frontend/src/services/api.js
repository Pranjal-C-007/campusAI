import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: inject JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('campuspilot_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle session expiry & refresh token rotation
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response && error.response.status === 401 && !originalRequest?._retry) {
      const refreshToken = localStorage.getItem('campuspilot_refresh_token');
      if (refreshToken && !originalRequest?.url?.includes('/auth/refresh') && !originalRequest?.url?.includes('/auth/login')) {
        originalRequest._retry = true;
        try {
          const { data } = await axios.post('/api/auth/refresh', { refresh_token: refreshToken });
          localStorage.setItem('campuspilot_token', data.access_token);
          if (data.refresh_token) {
            localStorage.setItem('campuspilot_refresh_token', data.refresh_token);
          }
          originalRequest.headers.Authorization = `Bearer ${data.access_token}`;
          return api(originalRequest);
        } catch {
          // Refresh failed, fall through to logout
        }
      }

      const currentPath = window.location.pathname;
      if (!currentPath.includes('/login') && !currentPath.includes('/register')) {
        localStorage.removeItem('campuspilot_token');
        localStorage.removeItem('campuspilot_refresh_token');
        localStorage.removeItem('campuspilot_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
