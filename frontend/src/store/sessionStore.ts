import { create } from 'zustand';

interface Session {
  id: string;
  inviteToken: string;
  inviteUrl: string;
  status: 'active' | 'completed' | 'cancelled';
}

interface SessionStore {
  currentSession: Session | null;
  sessions: Session[];
  setCurrentSession: (session: Session | null) => void;
  addSession: (session: Session) => void;
  updateSession: (id: string, updates: Partial<Session>) => void;
}

export const useSessionStore = create<SessionStore>((set) => ({
  currentSession: null,
  sessions: [],
  setCurrentSession: (session: Session | null) => set({ currentSession: session }),
  addSession: (session: Session) =>
    set((state) => ({ sessions: [...state.sessions, session] })),
  updateSession: (id: string, updates: Partial<Session>) =>
    set((state) => ({
      sessions: state.sessions.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    })),
}));
