import { create } from 'zustand';
import { Session } from '../types';

interface SessionStoreState {
  activeSession: Session | null;
  setActiveSession: (session: Session | null) => void;
}

/** Holds the session currently being viewed/joined for cross-page access. */
export const useSessionStore = create<SessionStoreState>((set) => ({
  activeSession: null,
  setActiveSession: (session) => set({ activeSession: session }),
}));
