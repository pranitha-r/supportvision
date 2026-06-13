import mongoose, { Schema, Document } from 'mongoose';

export interface ISession extends Document {
  agentId: string;
  customerId?: string;
  inviteToken: string;
  inviteUrl: string;
  status: 'active' | 'completed' | 'cancelled';
  startedAt: Date;
  endedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    agentId: { type: String, required: true },
    customerId: { type: String },
    inviteToken: { type: String, required: true, unique: true },
    inviteUrl: { type: String, required: true },
    status: { type: String, enum: ['active', 'completed', 'cancelled'], default: 'active' },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
  },
  { timestamps: true }
);

export const Session = mongoose.model<ISession>('Session', sessionSchema);
