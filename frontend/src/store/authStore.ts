import { create } from 'zustand';

interface AuthStore {
  token: string | null;
  user: any | null;
  setAuth: (token: string, user: any) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  token: localStorage.getItem('supportvision_token'),
  user: localStorage.getItem('supportvision_user')
    ? JSON.parse(localStorage.getItem('supportvision_user')!)
    : null,
  setAuth: (token: string, user: any) => {
    localStorage.setItem('supportvision_token', token);
    localStorage.setItem('supportvision_user', JSON.stringify(user));
    set({ token, user });
  },
  clearAuth: () => {
    localStorage.removeItem('supportvision_token');
    localStorage.removeItem('supportvision_user');
    set({ token: null, user: null });
  },
}));
