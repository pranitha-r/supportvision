import { io, Socket } from 'socket.io-client';
import { config } from '../config';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(config.socketUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });
  }
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function onSocketEvent(event: string, callback: (...args: any[]) => void): void {
  const s = getSocket();
  s.on(event, callback);
}

export function emitSocketEvent(event: string, data?: any): void {
  const s = getSocket();
  s.emit(event, data);
}
