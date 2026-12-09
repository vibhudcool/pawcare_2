import mongoose, { Schema, model, models } from "mongoose";

const vaccinationSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    petId: { type: String, required: true, index: true },
    vaccineName: { type: String, required: true, trim: true, maxlength: 80 },
    // Dates are stored as YYYY-MM-DD strings.
    vaccinationDate: { type: String, required: true },
    nextDueDate: { type: String, required: true },
    notes: { type: String, default: "", maxlength: 300 },
    // Who wrote the record — the owner, or the vet during a consultation.
    createdByUserId: { type: String, default: "" },
    createdByName: { type: String, default: "", trim: true, maxlength: 80 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export interface VaccinationDoc {
  _id: mongoose.Types.ObjectId;
  ownerId: string;
  petId: string;
  vaccineName: string;
  vaccinationDate: string;
  nextDueDate: string;
  notes: string;
  createdByUserId: string;
  createdByName: string;
  createdAt: Date;
}

vaccinationSchema.index({ ownerId: 1, petId: 1, vaccinationDate: -1 });

export const Vaccination =
  models.Vaccination ?? model("Vaccination", vaccinationSchema);
