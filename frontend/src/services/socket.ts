import { io, Socket } from 'socket.io-client';
import { config, TOKEN_STORAGE_KEY } from '../config';

let socket: Socket | null = null;

/**
 * Returns a singleton authenticated Socket.IO connection. Reconnection is
 * enabled so the 60s server-side grace window can restore an interrupted call.
 */
export function getSocket(): Socket {
  if (socket && socket.connected) return socket;
  if (socket) return socket;

  socket = io(config.socketUrl, {
    auth: { token: localStorage.getItem(TOKEN_STORAGE_KEY) },
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });
  return socket;
}

/** Promise-based emit helper for request/response style socket events. */
export function emitWithAck<T = unknown>(event: string, payload?: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    getSocket().emit(event, payload, (response: T & { error?: string }) => {
      if (response && (response as { error?: string }).error) {
        reject(new Error((response as { error?: string }).error));
      } else {
        resolve(response);
      }
    });
  });
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}
