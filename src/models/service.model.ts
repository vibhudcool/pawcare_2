import mongoose, { Schema, model, models } from "mongoose";

/** A bookable service, with the price the admin can change at any time. */
const serviceSchema = new Schema(
  {
    // Matches the id in `src/lib/constants.ts` so the booking flow can map a
    // service id to a price without hardcoding anything.
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    kind: {
      type: String,
      enum: ["grooming", "veterinary", "wellness", "boarding"],
      required: true,
    },
    price: { type: Number, required: true, min: 0 },
    duration: { type: String, default: "", maxlength: 40 },
    description: { type: String, default: "", maxlength: 400 },
    services: { type: [String], default: [] },
    image: { type: String, default: "" },
    popular: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export interface ServiceDoc {
  _id: mongoose.Types.ObjectId;
  id: string;
  name: string;
  kind: "grooming" | "veterinary" | "wellness" | "boarding";
  price: number;
  duration: string;
  description: string;
  services: string[];
  image: string;
  popular: boolean;
  active: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export const Service = models.Service ?? model("Service", serviceSchema);
