import { Server as IOServer } from 'socket.io';

let io: IOServer | null = null;

export function setIO(server: IOServer): void {
  io = server;
}

export function getIO(): IOServer {
  if (!io) throw new Error('Socket.IO server not initialised');
  return io;
}

/** Convenience helper to broadcast to everyone in a session room. */
export function emitToSession(sessionId: string, event: string, payload: unknown): void {
  io?.to(sessionId).emit(event, payload);
}
