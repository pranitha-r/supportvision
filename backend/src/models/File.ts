import { Document, Model, Schema, Types, model } from 'mongoose';

export interface IFile extends Document {
  sessionId: string;
  uploaderId: Types.ObjectId;
  uploaderName: string;
  fileName: string; // original name
  storedName: string; // name on disk
  filePath: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
  updatedAt: Date;
}

const fileSchema = new Schema<IFile>(
  {
    sessionId: { type: String, required: true, index: true },
    uploaderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    uploaderName: { type: String, required: true },
    fileName: { type: String, required: true },
    storedName: { type: String, required: true },
    filePath: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
  },
  { timestamps: true }
);

export const FileModel: Model<IFile> = model<IFile>('File', fileSchema);
