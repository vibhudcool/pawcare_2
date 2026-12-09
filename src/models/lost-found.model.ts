import mongoose, { Schema, model, models } from "mongoose";

/** A missing or found pet report, shown on the public Lost & Found board. */
export const LOST_FOUND_STATUSES = ["missing", "found", "resolved"] as const;
export type LostFoundStatus = (typeof LOST_FOUND_STATUSES)[number];

const lostFoundSchema = new Schema(
  {
    reporterId: { type: String, required: true, index: true },
    reporterName: { type: String, required: true, trim: true, maxlength: 80 },
    status: { type: String, enum: LOST_FOUND_STATUSES, default: "missing" },
    petName: { type: String, default: "", trim: true, maxlength: 60 },
    type: { type: String, enum: ["Dog", "Cat", "Other"], required: true },
    breed: { type: String, default: "", trim: true, maxlength: 60 },
    color: { type: String, default: "", trim: true, maxlength: 60 },
    gender: { type: String, enum: ["Male", "Female", "Unknown"], default: "Unknown" },
    lastSeenDate: { type: String, default: "" },
    location: { type: String, required: true, trim: true, maxlength: 160 },
    city: { type: String, default: "", trim: true, maxlength: 80 },
    state: { type: String, default: "", trim: true, maxlength: 80 },
    description: { type: String, default: "", maxlength: 1000 },
    image: { type: String, default: "" },
    contactName: { type: String, default: "", trim: true, maxlength: 80 },
    contactPhone: { type: String, default: "", trim: true, maxlength: 30 },
    contactEmail: { type: String, default: "", trim: true, maxlength: 120 },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export interface LostFoundDoc {
  _id: mongoose.Types.ObjectId;
  reporterId: string;
  reporterName: string;
  status: LostFoundStatus;
  petName: string;
  type: "Dog" | "Cat" | "Other";
  breed: string;
  color: string;
  gender: "Male" | "Female" | "Unknown";
  lastSeenDate: string;
  location: string;
  city: string;
  state: string;
  description: string;
  image: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

lostFoundSchema.index({ status: 1, createdAt: -1 });
lostFoundSchema.index({ reporterId: 1, createdAt: -1 });

export const LostFound =
  models.LostFound ?? model("LostFound", lostFoundSchema);
