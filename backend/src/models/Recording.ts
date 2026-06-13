import mongoose, { Schema, Document } from 'mongoose';

export interface IRecording extends Document {
  sessionId: string;
  fileName: string;
  filePath: string;
  status: 'recording' | 'processing' | 'ready' | 'failed';
  duration?: number;
  size?: number;
  createdAt: Date;
}

const recordingSchema = new Schema<IRecording>(
  {
    sessionId: { type: String, required: true },
    fileName: { type: String, required: true },
    filePath: { type: String, required: true },
    status: { type: String, enum: ['recording', 'processing', 'ready', 'failed'], default: 'recording' },
    duration: { type: Number },
    size: { type: Number },
  },
  { timestamps: true }
);

export const Recording = mongoose.model<IRecording>('Recording', recordingSchema);
