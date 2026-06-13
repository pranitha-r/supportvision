import { Document, Model, Schema, Types, model } from 'mongoose';
import { SessionEventType } from '../types';

export interface ISessionEvent extends Document {
  sessionId: string;
  eventType: SessionEventType;
  actorId?: Types.ObjectId;
  metadata?: Record<string, unknown>;
  timestamp: Date;
}

const sessionEventSchema = new Schema<ISessionEvent>(
  {
    sessionId: { type: String, required: true, index: true },
    eventType: { type: String, enum: Object.values(SessionEventType), required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User' },
    metadata: { type: Schema.Types.Mixed },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

export const SessionEvent: Model<ISessionEvent> = model<ISessionEvent>(
  'SessionEvent',
  sessionEventSchema
);
