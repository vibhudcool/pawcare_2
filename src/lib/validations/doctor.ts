import { z } from "zod";

const urlRegex = /^https?:\/\/.+/;

/** Used when a vet account creates its own doctor profile. */
export const doctorProfileSchema = z.object({
  name: z
    .string()
    .min(3, "Please enter the doctor's name")
    .max(80, "Name is too long")
    .refine((value) => /^Dr\.?\s/i.test(value.trim()), {
      message: "Please start the name with “Dr.”",
    }),
  qualification: z
    .string()
    .min(3, "Please enter the qualification")
    .max(120, "Qualification is too long"),
  specialty: z
    .string()
    .min(3, "Please enter a specialty")
    .max(120, "Specialty is too long"),
  // Set from a number input, so a plain number keeps the form types simple.
  experienceYears: z
    .number({ message: "Please enter years of experience" })
    .min(0, "Experience cannot be negative")
    .max(60, "Please enter a valid number of years"),
  bio: z.string().max(400, "Bio is too long").optional().default(""),
  clinicAddress: z.string().max(240, "Address is too long").optional().default(""),
  state: z.string().max(80, "State is too long").optional().default(""),
  city: z.string().max(80, "City is too long").optional().default(""),
  image: z
    .string()
    .optional()
    .refine((value) => !value || urlRegex.test(value), {
      message: "Please enter a valid image URL",
    }),
});

export type DoctorProfileInput = z.input<typeof doctorProfileSchema>;

/** Editing just the clinic location. */
export const clinicDetailsSchema = z.object({
  clinicAddress: z.string().max(240, "Address is too long").optional().default(""),
  state: z.string().max(80, "State is too long").optional().default(""),
  city: z.string().max(80, "City is too long").optional().default(""),
});

export type ClinicDetailsInput = z.input<typeof clinicDetailsSchema>;

export const slotInputSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please pick a valid date")
    .refine((date) => date >= new Date().toISOString().slice(0, 10), {
      message: "Slot date cannot be in the past",
    }),
  time: z.string().min(1, "Please choose a time"),
  mode: z.enum(["video", "in_clinic"], { message: "Please choose a mode" }),
});

export type SlotInput = z.infer<typeof slotInputSchema>;
