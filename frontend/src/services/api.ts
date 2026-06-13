import { config } from '../config';

const API_URL = config.apiUrl;

interface LoginPayload {
  email: string;
  password: string;
}

interface LoginResponse {
  token: string;
  user: any;
}

export const authApi = {
  login: async (payload: LoginPayload): Promise<LoginResponse> => {
    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('Login failed');
    return response.json();
  },

  register: async (payload: any): Promise<LoginResponse> => {
    const response = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('Registration failed');
    return response.json();
  },
};

export const sessionApi = {
  createSession: async (token: string): Promise<any> => {
    const response = await fetch(`${API_URL}/api/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error('Failed to create session');
    return response.json();
  },

  getSession: async (sessionId: string): Promise<any> => {
    const response = await fetch(`${API_URL}/api/sessions/${sessionId}`);
    if (!response.ok) throw new Error('Failed to fetch session');
    return response.json();
  },
};
