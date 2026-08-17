import mongoose, { Schema, model, models } from "mongoose";

export interface SavedJobDoc {
  _id: mongoose.Types.ObjectId;
  seeker_id: string;
  job_id: string;
  created_at: Date;
}

const SavedJobSchema = new Schema<SavedJobDoc>(
  {
    seeker_id: { type: String, required: true, index: true },
    job_id: { type: String, required: true, index: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } }
);

SavedJobSchema.index({ seeker_id: 1, job_id: 1 }, { unique: true });

const SavedJob = (models.SavedJob as mongoose.Model<SavedJobDoc>) || model<SavedJobDoc>("SavedJob", SavedJobSchema);
export default SavedJob;
