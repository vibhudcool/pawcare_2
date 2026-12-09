import mongoose, { Schema, model, models } from "mongoose";

/**
 * A single entry in a pet's health file.
 *
 * `type` decides which part of the health record it belongs to. Records are
 * always linked to a pet and its owner; `createdByUserId` records who wrote
 * it (the owner, or the veterinarian during a visit).
 */
export const HEALTH_RECORD_TYPES = [
  "vaccination",
  "medical",
  "allergy",
  "condition",
  "medication",
  "visit",
  "prescription",
  "report",
] as const;

export type HealthRecordType = (typeof HEALTH_RECORD_TYPES)[number];

export interface HealthRecordAttachment {
  name: string;
  url: string;
}

const healthRecordSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    petId: { type: String, required: true, index: true },
    type: { type: String, enum: HEALTH_RECORD_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 1500 },
    // YYYY-MM-DD — when the event happened (a visit, a dose, a diagnosis).
    recordDate: { type: String, required: true },
    // Optional follow-up date (next dose, next check-up).
    nextDueDate: { type: String, default: "" },
    attachments: {
      type: [{ name: String, url: String }],
      default: [],
    },
    createdByUserId: { type: String, default: "" },
    createdByName: { type: String, default: "", trim: true, maxlength: 80 },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export interface HealthRecordDoc {
  _id: mongoose.Types.ObjectId;
  ownerId: string;
  petId: string;
  type: HealthRecordType;
  title: string;
  description: string;
  recordDate: string;
  nextDueDate: string;
  attachments: HealthRecordAttachment[];
  createdByUserId: string;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}

export const HealthRecord =
  models.HealthRecord ?? model("HealthRecord", healthRecordSchema);
