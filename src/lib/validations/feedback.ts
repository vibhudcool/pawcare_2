import { z } from "zod";

export const feedbackSchema = z.object({
  appointmentId: z.string().min(1, "Please choose an appointment"),
  // The rating is set from the star buttons, never typed, so a plain
  // number is enough here (a coerce schema would make the form type `unknown`).
  rating: z
    .number({ message: "Please choose a rating" })
    .min(1, "Please choose a rating")
    .max(5, "Rating must be between 1 and 5"),
  message: z
    .string()
    .min(5, "Please write a few words")
    .max(600, "Feedback is too long"),
});

export type FeedbackInput = z.infer<typeof feedbackSchema>;
