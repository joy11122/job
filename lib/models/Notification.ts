import mongoose, { Schema, model, models } from "mongoose";

export interface NotificationDoc {
  _id: mongoose.Types.ObjectId;
  user_id: string;
  type: string;
  message: string;
  read: boolean;
  created_at: Date;
}

const NotificationSchema = new Schema<NotificationDoc>(
  {
    user_id: { type: String, required: true },
    type: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } }
);

// The bell/list view is always "this user's notifications, newest first",
// and the unread badge is "this user's unread count" — one compound index
// covers both instead of a single-field index on user_id plus a full
// collection scan for the read filter.
NotificationSchema.index({ user_id: 1, created_at: -1 });
NotificationSchema.index({ user_id: 1, read: 1 });

const Notification =
  (models.Notification as mongoose.Model<NotificationDoc>) ||
  model<NotificationDoc>("Notification", NotificationSchema);
export default Notification;
