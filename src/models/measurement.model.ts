import mongoose, { Schema, model, models } from "mongoose";

/** One weight / height reading in a pet's growth history. */
const measurementSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    petId: { type: String, required: true, index: true },
    // Stored in kilograms / centimetres.
    weight: { type: Number, required: true, min: 0, max: 300 },
    height: { type: Number, default: null, min: 0, max: 250 },
    // YYYY-MM-DD — the day the measurement was taken.
    measuredDate: { type: String, required: true },
    notes: { type: String, default: "", maxlength: 200 },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export interface MeasurementDoc {
  _id: mongoose.Types.ObjectId;
  ownerId: string;
  petId: string;
  weight: number;
  height: number | null;
  measuredDate: string;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

measurementSchema.index({ ownerId: 1, petId: 1, measuredDate: -1 });

export const Measurement =
  models.Measurement ?? model("Measurement", measurementSchema);
