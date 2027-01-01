import { z } from "zod";

export const answerSchema = z.object({
  questionId: z.string().min(1),
  answer: z.string().trim().min(1, "Write your answer").max(2000),
});
