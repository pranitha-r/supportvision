import { Document, Model, Schema, Types, model } from 'mongoose';
import { RecordingStatus } from '../types';

export interface IRecording extends Document {
  sessionId: string;
  startedBy: Types.ObjectId;
  filePath?: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  status: RecordingStatus;
  startedAt: Date;
  stoppedAt?: Date;
  durationSeconds?: number;
  createdAt: Date;
  updatedAt: Date;
}

const recordingSchema = new Schema<IRecording>(
  {
    sessionId: { type: String, required: true, index: true },
    startedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    filePath: { type: String },
    fileName: { type: String },
    mimeType: { type: String },
    sizeBytes: { type: Number },
    status: {
      type: String,
      enum: Object.values(RecordingStatus),
      default: RecordingStatus.Recording,
      index: true,
    },
    startedAt: { type: Date, default: Date.now },
    stoppedAt: { type: Date },
    durationSeconds: { type: Number },
  },
  { timestamps: true }
);

export const Recording: Model<IRecording> = model<IRecording>('Recording', recordingSchema);
