/** Centralised frontend configuration sourced from Vite env vars. */
export const config = {
  apiUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:4000',
  socketUrl: import.meta.env.VITE_SOCKET_URL ?? import.meta.env.VITE_API_URL ?? 'http://localhost:4000',
};

export const TOKEN_STORAGE_KEY = 'supportvision_token';
export const USER_STORAGE_KEY = 'supportvision_user';
