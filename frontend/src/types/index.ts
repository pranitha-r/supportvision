export type UserRole = 'agent' | 'customer' | 'admin';

export type SessionStatus = 'pending' | 'active' | 'ended';

export type RecordingStatus = 'recording' | 'processing' | 'ready' | 'failed';

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Participant {
  userId: string;
  role: string;
  joinTime?: string;
  leaveTime?: string;
  connected: boolean;
}

export interface Session {
  _id: string;
  sessionId: string;
  title: string;
  agentId: User | string;
  customerId?: User | string;
  status: SessionStatus;
  inviteToken: string;
  startTime?: string;
  endTime?: string;
  duration: number;
  participants: Participant[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatFile {
  _id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploaderName: string;
}

export interface Message {
  _id: string;
  sessionId: string;
  senderId: string;
  senderName: string;
  content: string;
  fileId?: ChatFile | string | null;
  timestamp: string;
}

export interface Recording {
  _id: string;
  sessionId: string;
  startedBy: string;
  fileName?: string;
  status: RecordingStatus;
  startedAt: string;
  stoppedAt?: string;
  durationSeconds?: number;
  sizeBytes?: number;
}

export interface SessionEvent {
  _id: string;
  sessionId: string;
  eventType: string;
  actorId?: string;
  metadata?: Record<string, unknown>;
  timestamp: string;
}

export interface Analytics {
  activeSessions: number;
  completedSessions: number;
  pendingSessions: number;
  averageDurationSeconds: number;
  totalDurationSeconds: number;
  liveMediaRooms: number;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
}

/** A remote participant's media as rendered in the call grid. */
export interface RemoteStream {
  peerId: string;
  displayName: string;
  stream: MediaStream;
  hasVideo: boolean;
  hasAudio: boolean;
  audioEnabled: boolean;
  videoEnabled: boolean;
}
