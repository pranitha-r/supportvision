/**
 * Placeholder service for message management.
 */

import { Message, IMessage } from '../models/Message';
import { logger } from '../utils/logger';

export class MessageService {
  async createMessage(sessionId: string, senderId: string, senderName: string, content: string): Promise<IMessage> {
    try {
      const message = new Message({
        sessionId,
        senderId,
        senderName,
        content,
      });

      await message.save();
      return message;
    } catch (error) {
      logger.error('Failed to create message', error);
      throw error;
    }
  }

  async getSessionMessages(sessionId: string): Promise<IMessage[]> {
    return Message.find({ sessionId }).sort({ createdAt: 1 });
  }
}

export const messageService = new MessageService();
