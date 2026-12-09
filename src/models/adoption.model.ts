import mongoose, { Schema, model, models } from "mongoose";

/** A pet listed for adoption, with the inquiries it has received. */
export const ADOPTION_STATUSES = ["available", "adopted"] as const;
export type AdoptionStatus = (typeof ADOPTION_STATUSES)[number];

const adoptionSchema = new Schema(
  {
    createdByUserId: { type: String, required: true, index: true },
    createdByName: { type: String, default: "", trim: true, maxlength: 80 },
    status: { type: String, enum: ADOPTION_STATUSES, default: "available" },
    petName: { type: String, required: true, trim: true, maxlength: 60 },
    type: { type: String, enum: ["Dog", "Cat", "Other"], required: true },
    breed: { type: String, default: "", trim: true, maxlength: 60 },
    age: { type: String, default: "", trim: true, maxlength: 20 },
    gender: { type: String, enum: ["Male", "Female", "Unknown"], default: "Unknown" },
    description: { type: String, default: "", maxlength: 1200 },
    image: { type: String, default: "" },
    city: { type: String, default: "", trim: true, maxlength: 80 },
    state: { type: String, default: "", trim: true, maxlength: 80 },
    inquiries: {
      type: [
        {
          userId: String,
          name: String,
          email: String,
          phone: String,
          message: String,
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export interface AdoptionInquiry {
  userId: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  createdAt: Date;
}

export interface AdoptionDoc {
  _id: mongoose.Types.ObjectId;
  createdByUserId: string;
  createdByName: string;
  status: AdoptionStatus;
  petName: string;
  type: "Dog" | "Cat" | "Other";
  breed: string;
  age: string;
  gender: "Male" | "Female" | "Unknown";
  description: string;
  image: string;
  city: string;
  state: string;
  inquiries: AdoptionInquiry[];
  createdAt: Date;
  updatedAt: Date;
}

adoptionSchema.index({ status: 1, createdAt: -1 });
adoptionSchema.index({ createdByUserId: 1, createdAt: -1 });

export const Adoption =
  models.Adoption ?? model("Adoption", adoptionSchema);
