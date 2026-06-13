import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '../services/socket';
import { getMessages } from '../services/sessionService';
import { Message } from '../types';

interface TypingUser {
  userId: string;
  displayName: string;
}

export interface ChatState {
  messages: Message[];
  typingUsers: TypingUser[];
  sendMessage: (content: string, fileId?: string) => void;
  notifyTyping: (isTyping: boolean) => void;
}

/** Manages chat history, live messages and typing indicators over Socket.IO. */
export function useChat(sessionId: string, enabled: boolean): ChatState {
  const [messages, setMessages] = useState<Message[]>([]);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled || !sessionId) return;
    let mounted = true;
    const socket = getSocket();

    getMessages(sessionId)
      .then((history) => mounted && setMessages(history))
      .catch(() => undefined);

    const onMessage = (msg: Message) => {
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
    };
    const onTyping = ({
      userId,
      displayName,
      isTyping,
    }: {
      userId: string;
      displayName: string;
      isTyping: boolean;
    }) => {
      setTypingUsers((prev) => {
        if (isTyping) {
          return prev.some((u) => u.userId === userId) ? prev : [...prev, { userId, displayName }];
        }
        return prev.filter((u) => u.userId !== userId);
      });
    };

    socket.on('chatMessage', onMessage);
    socket.on('typing', onTyping);

    return () => {
      mounted = false;
      socket.off('chatMessage', onMessage);
      socket.off('typing', onTyping);
    };
  }, [sessionId, enabled]);

  const sendMessage = useCallback((content: string, fileId?: string) => {
    if (!content.trim() && !fileId) return;
    getSocket().emit('chatMessage', { content: content.trim() || (fileId ? '📎 Shared a file' : ''), fileId });
  }, []);

  const notifyTyping = useCallback((isTyping: boolean) => {
    getSocket().emit('typing', { isTyping });
    if (isTyping) {
      if (typingTimeout.current) clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => getSocket().emit('typing', { isTyping: false }), 2500);
    }
  }, []);

  return { messages, typingUsers, sendMessage, notifyTyping };
}
