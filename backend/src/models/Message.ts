import { Document, Model, Schema, Types, model } from 'mongoose';

export interface IMessage extends Document {
  sessionId: string;
  senderId: Types.ObjectId;
  senderName: string;
  content: string;
  fileId?: Types.ObjectId; // optional attachment reference
  timestamp: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    sessionId: { type: String, required: true, index: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    senderName: { type: String, required: true },
    content: { type: String, required: true },
    fileId: { type: Schema.Types.ObjectId, ref: 'File' },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

export const Message: Model<IMessage> = model<IMessage>('Message', messageSchema);
