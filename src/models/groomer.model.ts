import mongoose, { Schema, model, models } from "mongoose";

/** A groomer who can be assigned grooming appointments. */
const groomerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, default: "", trim: true, maxlength: 120, index: true },
    phone: { type: String, default: "", trim: true, maxlength: 30 },
    bio: { type: String, default: "", maxlength: 500 },
    specialties: { type: [String], default: [] },
    image: { type: String, default: "" },
    active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export interface GroomerDoc {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  bio: string;
  specialties: string[];
  image: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const Groomer = models.Groomer ?? model("Groomer", groomerSchema);
