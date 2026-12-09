import mongoose, { Schema, model, models } from "mongoose";

/**
 * Feedback left by a pet owner, optionally about a specific veterinarian.
 */
const feedbackSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    ownerName: { type: String, default: "", trim: true, maxlength: 80 },
    appointmentId: { type: String, default: "" },
    // Set when the visit was a veterinary consultation.
    doctorId: { type: String, default: "" },
    doctorName: { type: String, default: "", trim: true, maxlength: 80 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    message: { type: String, required: true, trim: true, maxlength: 600 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export interface FeedbackDoc {
  _id: mongoose.Types.ObjectId;
  ownerId: string;
  ownerName: string;
  appointmentId: string;
  doctorId: string;
  doctorName: string;
  rating: number;
  message: string;
  createdAt: Date;
}

// One review per appointment — enforced in the schema, not just the action.
feedbackSchema.index({ appointmentId: 1 }, { unique: true });

export const Feedback = models.Feedback ?? model("Feedback", feedbackSchema);
