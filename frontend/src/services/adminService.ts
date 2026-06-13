import { api } from './api';
import { Analytics, Session, SessionEvent } from '../types';

export async function getAllSessions(): Promise<Session[]> {
  const { data } = await api.get('/admin/sessions');
  return data.sessions;
}

export async function getAnalytics(): Promise<Analytics> {
  const { data } = await api.get('/admin/analytics');
  return data.analytics;
}

export async function forceEndSession(sessionId: string): Promise<Session> {
  const { data } = await api.post(`/admin/sessions/${sessionId}/force-end`);
  return data.session;
}

export async function getSessionLogs(sessionId: string): Promise<SessionEvent[]> {
  const { data } = await api.get(`/admin/sessions/${sessionId}/logs`);
  return data.events;
}
