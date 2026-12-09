import mongoose, { Schema, model, models } from "mongoose";

/**
 * The outcome of a grooming visit — written by the groomer, with optional
 * before / after photos and the owner's review.
 */
const groomingRecordSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    petId: { type: String, required: true, index: true },
    appointmentId: { type: String, default: "", index: true },
    serviceName: { type: String, required: true, trim: true, maxlength: 120 },
    groomerId: { type: String, default: "" },
    groomerName: { type: String, default: "", trim: true, maxlength: 80 },
    serviceDate: { type: String, required: true },
    notes: { type: String, default: "", maxlength: 800 },
    beforeImage: { type: String, default: "" },
    afterImage: { type: String, default: "" },
    // Owner's review of this grooming visit.
    rating: { type: Number, default: 0, min: 0, max: 5 },
    review: { type: String, default: "", maxlength: 600 },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export interface GroomingRecordDoc {
  _id: mongoose.Types.ObjectId;
  ownerId: string;
  petId: string;
  appointmentId: string;
  serviceName: string;
  groomerId: string;
  groomerName: string;
  serviceDate: string;
  notes: string;
  beforeImage: string;
  afterImage: string;
  rating: number;
  review: string;
  createdAt: Date;
  updatedAt: Date;
}

groomingRecordSchema.index({ ownerId: 1, petId: 1, visitDate: -1 });
groomingRecordSchema.index({ groomerId: 1, visitDate: -1 });

export const GroomingRecord =
  models.GroomingRecord ?? model("GroomingRecord", groomingRecordSchema);
