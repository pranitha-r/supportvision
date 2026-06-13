import { Request } from 'express';

export enum UserRole {
  Agent = 'agent',
  Customer = 'customer',
  Admin = 'admin',
}

export enum SessionStatus {
  Pending = 'pending', // created, waiting for participants
  Active = 'active', // at least one participant connected
  Ended = 'ended',
}

export enum RecordingStatus {
  Recording = 'recording',
  Processing = 'processing',
  Ready = 'ready',
  Failed = 'failed',
}

export enum SessionEventType {
  SessionCreated = 'session_created',
  SessionStarted = 'session_started',
  SessionEnded = 'session_ended',
  ParticipantJoined = 'participant_joined',
  ParticipantLeft = 'participant_left',
  ParticipantDisconnected = 'participant_disconnected',
  ParticipantReconnected = 'participant_reconnected',
  RecordingStarted = 'recording_started',
  RecordingStopped = 'recording_stopped',
  FileShared = 'file_shared',
}

/** Decoded JWT payload attached to authenticated requests. */
export interface JwtPayload {
  sub: string; // user id
  role: UserRole;
  name: string;
  email: string;
}

/** Express request enriched with the authenticated user. */
export interface AuthedRequest extends Request {
  user?: JwtPayload;
}
