import mongoose, { Schema, model, models } from "mongoose";

/**
 * Extra location details for a pet owner. Kept in its own collection so we
 * don't have to touch Better Auth's `user` document.
 */
const userProfileSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    state: { type: String, default: "", trim: true, maxlength: 80 },
    city: { type: String, default: "", trim: true, maxlength: 80 },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export interface UserProfileDoc {
  _id: mongoose.Types.ObjectId;
  userId: string;
  state: string;
  city: string;
  createdAt: Date;
}

export const UserProfile: mongoose.Model<UserProfileDoc> =
  (models.UserProfile as mongoose.Model<UserProfileDoc>) ??
  model<UserProfileDoc>("UserProfile", userProfileSchema);
