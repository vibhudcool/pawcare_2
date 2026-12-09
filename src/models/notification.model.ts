import mongoose, { Schema, model, models } from "mongoose";

export const NOTIFICATION_TYPES = [
  "status",
  "rating_request",
  "payment",
  "welcome",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

const notificationSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 400 },
    appointmentId: { type: String, default: "" },
    doctorId: { type: String, default: "" },
    doctorName: { type: String, default: "", trim: true, maxlength: 80 },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export interface NotificationDoc {
  _id: mongoose.Types.ObjectId;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  appointmentId: string;
  doctorId: string;
  doctorName: string;
  isRead: boolean;
  createdAt: Date;
}

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

export const Notification: mongoose.Model<NotificationDoc> =
  (models.Notification as mongoose.Model<NotificationDoc>) ??
  model<NotificationDoc>("Notification", notificationSchema);
