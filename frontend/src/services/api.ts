import axios, { AxiosInstance } from 'axios';
import { config, TOKEN_STORAGE_KEY } from '../config';

/** Pre-configured Axios instance with JWT bearer injection + error unwrapping. */
export const api: AxiosInstance = axios.create({
  baseURL: `${config.apiUrl}/api`,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((req) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token && req.headers) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const message =
      error?.response?.data?.message ?? error?.message ?? 'An unexpected error occurred';
    // Auto-logout on auth failure (but not for the login request itself).
    if (error?.response?.status === 401 && !error.config?.url?.includes('/auth/')) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    return Promise.reject(new Error(message));
  }
);
