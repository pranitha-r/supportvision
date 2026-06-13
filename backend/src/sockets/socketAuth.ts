import { Socket } from 'socket.io';
import { ExtendedError } from 'socket.io/dist/namespace';
import { verifyToken } from '../utils/jwt';
import { JwtPayload } from '../types';

export interface AuthedSocket extends Socket {
  user: JwtPayload;
  data: {
    sessionId?: string;
    user?: JwtPayload;
  };
}

/**
 * Socket.IO middleware that authenticates the connection using the JWT supplied
 * in `socket.handshake.auth.token` (or the Authorization header).
 */
export function socketAuth(socket: Socket, next: (err?: ExtendedError) => void): void {
  try {
    const token =
      (socket.handshake.auth?.token as string | undefined) ??
      socket.handshake.headers.authorization?.replace('Bearer ', '');
    if (!token) return next(new Error('Authentication token missing'));

    const user = verifyToken(token);
    (socket as AuthedSocket).user = user;
    socket.data.user = user;
    next();
  } catch {
    next(new Error('Invalid authentication token'));
  }
}
