import { api } from './api';
import { Message, Recording, Session, SessionEvent } from '../types';

export async function createSession(title: string): Promise<{
  session: Session;
  inviteToken: string;
  inviteUrl: string;
}> {
  const { data } = await api.post('/sessions', { title });
  return data;
}

export async function listSessions(status?: string): Promise<Session[]> {
  const { data } = await api.get('/sessions', { params: status ? { status } : {} });
  return data.sessions;
}

export async function getSession(sessionId: string): Promise<{ session: Session; events: SessionEvent[] }> {
  const { data } = await api.get(`/sessions/${sessionId}`);
  return data;
}

export async function validateInviteToken(token: string): Promise<{
  valid: boolean;
  session: { sessionId: string; title: string; agent: { name: string } };
}> {
  const { data } = await api.get(`/sessions/token/${token}`);
  return data;
}

export async function joinSession(inviteToken: string): Promise<{ sessionId: string; session: Session }> {
  const { data } = await api.post('/sessions/join', { inviteToken });
  return data;
}

export async function endSession(sessionId: string): Promise<Session> {
  const { data } = await api.post('/sessions/end', { sessionId });
  return data.session;
}

export async function getMessages(sessionId: string): Promise<Message[]> {
  const { data } = await api.get(`/messages/${sessionId}`);
  return data.messages;
}

export async function listRecordings(sessionId?: string): Promise<Recording[]> {
  const { data } = await api.get('/recordings', { params: sessionId ? { sessionId } : {} });
  return data.recordings;
}

export async function startRecording(sessionId: string): Promise<Recording> {
  const { data } = await api.post('/recordings/start', { sessionId });
  return data.recording;
}

export async function stopRecording(sessionId: string): Promise<Recording> {
  const { data } = await api.post('/recordings/stop', { sessionId });
  return data.recording;
}
