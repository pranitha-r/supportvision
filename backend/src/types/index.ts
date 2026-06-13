/**
 * Common type definitions for the application.
 */

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'agent' | 'customer';
  createdAt: Date;
}

export interface Session {
  id: string;
  agentId: string;
  customerId?: string;
  status: 'active' | 'completed' | 'cancelled';
  createdAt: Date;
  endedAt?: Date;
}

export interface Message {
  id: string;
  sessionId: string;
  senderId: string;
  content: string;
  createdAt: Date;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode: number;
}
