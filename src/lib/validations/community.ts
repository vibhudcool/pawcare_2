import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const lostFoundSchema = z.object({
  status: z.enum(["missing", "found"], {
    message: "Please choose the report type",
  }),
  petName: z.string().max(60, "Name is too long").optional().default(""),
  type: z.enum(["Dog", "Cat", "Other"], { message: "Please select a pet type" }),
  breed: z.string().max(60).optional().default(""),
  color: z.string().max(60).optional().default(""),
  gender: z.enum(["Male", "Female", "Unknown"]).optional().default("Unknown"),
  lastSeenDate: z.literal("").or(z.string().regex(dateRegex)).optional().default(""),
  location: z
    .string()
    .min(1, "A location is required")
    .max(160, "Location is too long"),
  city: z.string().max(80).optional().default(""),
  state: z.string().max(80).optional().default(""),
  description: z.string().max(1000).optional().default(""),
  image: z.string().max(500).optional().default(""),
  contactName: z.string().max(80).optional().default(""),
  contactPhone: z.string().max(30).optional().default(""),
  contactEmail: z.string().max(120).optional().default(""),
});

export type LostFoundInput = z.input<typeof lostFoundSchema>;

export const adoptionSchema = z.object({
  petName: z.string().min(1, "Pet name is required").max(60),
  type: z.enum(["Dog", "Cat", "Other"], { message: "Please select a pet type" }),
  breed: z.string().max(60).optional().default(""),
  age: z.string().max(20).optional().default(""),
  gender: z.enum(["Male", "Female", "Unknown"]).optional().default("Unknown"),
  description: z.string().max(1200).optional().default(""),
  image: z.string().max(500).optional().default(""),
  city: z.string().max(80).optional().default(""),
  state: z.string().max(80).optional().default(""),
});

export type AdoptionInput = z.input<typeof adoptionSchema>;

export const adoptionInquirySchema = z.object({
  listingId: z.string().min(1, "Please choose a listing"),
  name: z.string().min(1, "Your name is required").max(80),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().max(30).optional().default(""),
  message: z.string().min(1, "Please write a short message").max(800),
});

export type AdoptionInquiryInput = z.input<typeof adoptionInquirySchema>;

export const consultationRequestSchema = z.object({
  petId: z.string().min(1, "Please select a pet"),
  doctorId: z.string().min(1, "Please choose a veterinarian"),
  reason: z.string().min(1, "Please tell us what the visit is about").max(300),
  preferredDate: z.string().regex(dateRegex, "Please pick a valid date"),
  preferredTime: z.string().max(20).optional().default(""),
  notes: z.string().max(400).optional().default(""),
});

export type ConsultationRequestInput = z.input<typeof consultationRequestSchema>;

export const groomerSchema = z.object({
  name: z.string().min(1, "Name is required").max(80),
  email: z.string().max(120).optional().default(""),
  phone: z.string().max(30).optional().default(""),
  bio: z.string().max(500).optional().default(""),
  specialties: z.string().max(200).optional().default(""),
  image: z.string().max(500).optional().default(""),
  active: z.boolean().optional().default(true),
});

export type GroomerInput = z.input<typeof groomerSchema>;
