import { z } from "zod";
import { HEALTH_RECORD_TYPES } from "@/models/health-record.model";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const optionalDate = z.literal("").or(z.string().regex(dateRegex));

export const healthRecordSchema = z
  .object({
    petId: z.string().min(1, "Please select a pet"),
    type: z.enum(HEALTH_RECORD_TYPES, { message: "Please choose a record type" }),
    title: z
      .string()
      .min(1, "A short title is required")
      .max(120, "Title is too long"),
    description: z.string().max(1500, "Description is too long").optional().default(""),
    recordDate: z.string().regex(dateRegex, "Please pick a valid date"),
    nextDueDate: optionalDate.optional().default(""),
    attachments: z
      .array(
        z.object({
          name: z.string().max(120),
          url: z.string().max(500),
        })
      )
      .max(6)
      .optional()
      .default([]),
  })
  .refine(
    (data) =>
      !data.nextDueDate || data.nextDueDate >= data.recordDate,
    {
      path: ["nextDueDate"],
      message: "Next due date must be on or after the record date",
    }
  );

export type HealthRecordInput = z.input<typeof healthRecordSchema>;

export const reminderSchema = z
  .object({
    petId: z.string().min(1, "Please select a pet"),
    category: z.enum(["vaccination", "deworming", "medication", "checkup"], {
      message: "Please choose a reminder type",
    }),
    title: z
      .string()
      .min(1, "A short title is required")
      .max(120, "Title is too long"),
    notes: z.string().max(400, "Notes are too long").optional().default(""),
    dueDate: z.string().regex(dateRegex, "Please pick a valid due date"),
  });

export type ReminderInput = z.input<typeof reminderSchema>;

export const measurementSchema = z
  .object({
    petId: z.string().min(1, "Please select a pet"),
    weight: z.coerce
      .number({ message: "Weight is required" })
      .positive("Weight must be greater than zero")
      .max(300, "That weight looks too large"),
    height: z.coerce
      .number()
      .positive("Height must be greater than zero")
      .max(250, "That height looks too large")
      .optional()
      .nullable(),
    measuredDate: z.string().regex(dateRegex, "Please pick a valid date"),
    notes: z.string().max(200, "Notes are too long").optional().default(""),
  });

export type MeasurementInput = z.input<typeof measurementSchema>;

export const groomingRecordSchema = z.object({
  petId: z.string().min(1, "Please select a pet"),
  appointmentId: z.string().optional().default(""),
  serviceName: z.string().min(1, "Service is required").max(120),
  serviceDate: z.string().regex(dateRegex, "Please pick a valid date"),
  notes: z.string().max(800, "Notes are too long").optional().default(""),
  beforeImage: z.string().max(500).optional().default(""),
  afterImage: z.string().max(500).optional().default(""),
});

export type GroomingRecordInput = z.input<typeof groomingRecordSchema>;
