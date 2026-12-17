import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 65000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('titans_token') || sessionStorage.getItem('titans_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname;
      if (path !== '/login' && path !== '/register') {
        localStorage.removeItem('titans_token');
        sessionStorage.removeItem('titans_token');
        localStorage.removeItem('titans_user');
        sessionStorage.removeItem('titans_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function getAuthToken() {
  return localStorage.getItem('titans_token') || sessionStorage.getItem('titans_token') || '';
}

export function getDetectionImageUrl(detectionId) {
  const token = getAuthToken();
  return `${API_BASE_URL}/detections/${detectionId}/image?token=${encodeURIComponent(token)}`;
}

export default api;
