import { Document, Model, Schema, Types, model } from 'mongoose';
import { SessionStatus } from '../types';

export interface IParticipant {
  userId: Types.ObjectId;
  role: string;
  joinTime?: Date;
  leaveTime?: Date;
  connected: boolean;
}

export interface ISession extends Document {
  sessionId: string; // public, human-shareable id (uuid)
  title: string;
  agentId: Types.ObjectId;
  customerId?: Types.ObjectId;
  status: SessionStatus;
  inviteToken: string;
  startTime?: Date;
  endTime?: Date;
  duration: number; // seconds
  participants: IParticipant[];
  createdAt: Date;
  updatedAt: Date;
}

const participantSchema = new Schema<IParticipant>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, required: true },
    joinTime: { type: Date },
    leaveTime: { type: Date },
    connected: { type: Boolean, default: false },
  },
  { _id: false }
);

const sessionSchema = new Schema<ISession>(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true, default: 'Support Session' },
    agentId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User' },
    status: {
      type: String,
      enum: Object.values(SessionStatus),
      default: SessionStatus.Pending,
      index: true,
    },
    inviteToken: { type: String, required: true, unique: true, index: true },
    startTime: { type: Date },
    endTime: { type: Date },
    duration: { type: Number, default: 0 },
    participants: { type: [participantSchema], default: [] },
  },
  { timestamps: true }
);

export const Session: Model<ISession> = model<ISession>('Session', sessionSchema);
