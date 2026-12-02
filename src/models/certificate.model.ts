import mongoose, { Schema, model, models } from "mongoose";

/**
 * A qualification / certificate uploaded by a veterinarian.
 * `doctorId` points at the Doctor profile, `ownerUserId` at the vet account
 * that owns it (used for the ownership check).
 */
const certificateSchema = new Schema(
  {
    doctorId: { type: String, required: true, index: true },
    ownerUserId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    issuingOrganization: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    year: { type: String, required: true, trim: true, maxlength: 12 },
    image: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export interface CertificateDoc {
  _id: mongoose.Types.ObjectId;
  doctorId: string;
  ownerUserId: string;
  title: string;
  issuingOrganization: string;
  year: string;
  image: string;
  createdAt: Date;
}

export const Certificate =
  models.Certificate ?? model("Certificate", certificateSchema);
