import { api } from './api';
import { config, TOKEN_STORAGE_KEY } from '../config';
import { ChatFile } from '../types';

export interface SessionFile extends ChatFile {
  sessionId: string;
  createdAt: string;
}

export async function listSessionFiles(sessionId: string): Promise<SessionFile[]> {
  const { data } = await api.get(`/files/session/${sessionId}`);
  return data.files;
}

export async function uploadFile(sessionId: string, file: File): Promise<ChatFile> {
  const form = new FormData();
  form.append('sessionId', sessionId);
  form.append('file', file);
  const { data } = await api.post('/files/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.file;
}

/** Authenticated download via fetch + blob (so the JWT header is sent). */
export async function downloadFile(fileId: string, fileName: string): Promise<void> {
  await downloadAuthed(`/files/${fileId}`, fileName);
}

export async function downloadRecording(recordingId: string, fileName: string): Promise<void> {
  await downloadAuthed(`/recordings/${recordingId}`, fileName);
}

async function downloadAuthed(path: string, fileName: string): Promise<void> {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const res = await fetch(`${config.apiUrl}/api${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Download failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
