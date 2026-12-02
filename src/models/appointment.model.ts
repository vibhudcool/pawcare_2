import mongoose, { Schema, model, models } from "mongoose";

export const APPOINTMENT_STATUSES = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

const appointmentSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    petId: { type: String, required: true, index: true },
    serviceName: { type: String, required: true, trim: true, maxlength: 120 },
    appointmentType: {
      type: String,
      enum: ["grooming", "veterinary"],
      required: true,
    },
    // Stored as YYYY-MM-DD (local date) to avoid timezone surprises.
    appointmentDate: { type: String, required: true },
    timeSlot: { type: String, required: true },
    // Set for veterinary consultations — the doctor the owner chose.
    doctorId: { type: String, default: "" },
    doctorName: { type: String, default: "", trim: true, maxlength: 80 },
    // "video" (online consult) or "in_clinic" (visit the store).
    mode: { type: String, enum: ["video", "in_clinic"], default: "in_clinic" },
    slotId: { type: String, default: "" },
    amount: { type: Number, default: 0 },
    paymentMethod: {
      type: String,
      enum: ["razorpay", "cod"],
      default: "cod",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "not_required"],
      default: "not_required",
    },
    paymentId: { type: String, default: "" },
    notes: { type: String, default: "", maxlength: 500 },
    status: {
      type: String,
      enum: APPOINTMENT_STATUSES,
      default: "pending",
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export interface AppointmentDoc {
  _id: mongoose.Types.ObjectId;
  ownerId: string;
  petId: string;
  serviceName: string;
  appointmentType: "grooming" | "veterinary";
  appointmentDate: string;
  timeSlot: string;
  doctorId: string;
  doctorName: string;
  mode: "video" | "in_clinic";
  slotId: string;
  amount: number;
  paymentMethod: "razorpay" | "cod";
  paymentStatus: "pending" | "paid" | "not_required";
  paymentId: string;
  notes: string;
  status: AppointmentStatus;
  createdAt: Date;
}

export const Appointment =
  models.Appointment ?? model("Appointment", appointmentSchema);
