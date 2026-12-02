import mongoose, { Schema, model, models } from "mongoose";

/**
 * A veterinarian that pet owners can choose when booking a consultation.
 * The 3 records are created automatically the first time they are needed
 * (see src/lib/doctors.ts) — no manual database setup required.
 */
export const SLOT_MODES = ["video", "in_clinic"] as const;
export type SlotMode = (typeof SLOT_MODES)[number];

const slotSchema = new Schema(
  {
    date: { type: String, required: true }, // YYYY-MM-DD
    time: { type: String, required: true }, // e.g. "10:00 AM"
    mode: { type: String, enum: SLOT_MODES, required: true },
    isBooked: { type: Boolean, default: false },
  },
  { _id: true }
);

const doctorSchema = new Schema(
  {
    // Short, human-friendly id shown in the UI, e.g. "VET-101".
    doctorId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    qualification: { type: String, required: true, trim: true, maxlength: 120 },
    specialty: { type: String, required: true, trim: true, maxlength: 120 },
    experienceYears: { type: Number, required: true, min: 0, max: 80 },
    image: { type: String, default: "" },
    bio: { type: String, default: "", maxlength: 400 },
    // Clinic location — used to show "nearby" doctors to pet owners.
    clinicAddress: { type: String, default: "", trim: true, maxlength: 240 },
    state: { type: String, default: "", trim: true, maxlength: 80 },
    city: { type: String, default: "", trim: true, maxlength: 80 },
    // The login email of the vet account that manages this profile.
    email: { type: String, default: "", trim: true, lowercase: true, index: true },
    // Bookable free slots owned by this doctor.
    slots: { type: [slotSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export interface DoctorDoc {
  _id: mongoose.Types.ObjectId;
  doctorId: string;
  name: string;
  qualification: string;
  specialty: string;
  experienceYears: number;
  image: string;
  bio: string;
  clinicAddress: string;
  state: string;
  city: string;
  email: string;
  slots: {
    _id: mongoose.Types.ObjectId;
    date: string;
    time: string;
    mode: SlotMode;
    isBooked: boolean;
  }[];
  createdAt: Date;
}

export const Doctor: mongoose.Model<DoctorDoc> =
  (models.Doctor as mongoose.Model<DoctorDoc>) ??
  model<DoctorDoc>("Doctor", doctorSchema);
