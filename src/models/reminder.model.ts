import mongoose, { Schema, model, models } from "mongoose";

/** Scheduled care tasks that are not vaccinations. */
export const REMINDER_CATEGORIES = [
  "vaccination",
  "deworming",
  "medication",
  "checkup",
] as const;

export type ReminderCategory = (typeof REMINDER_CATEGORIES)[number];

const reminderSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    petId: { type: String, required: true, index: true },
    category: { type: String, enum: REMINDER_CATEGORIES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    notes: { type: String, default: "", maxlength: 400 },
    dueDate: { type: String, required: true },
    status: { type: String, enum: ["pending", "completed"], default: "pending" },
    completedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export interface ReminderDoc {
  _id: mongoose.Types.ObjectId;
  ownerId: string;
  petId: string;
  category: ReminderCategory;
  title: string;
  notes: string;
  dueDate: string;
  status: "pending" | "completed";
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// Reminders are listed by due date and filtered by completion state.
reminderSchema.index({ ownerId: 1, dueDate: 1 });
reminderSchema.index({ ownerId: 1, status: 1 });

export const Reminder = models.Reminder ?? model("Reminder", reminderSchema);
