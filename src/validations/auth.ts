import { z } from "zod";

const email = z.email({ message: "Enter a valid email address" }).transform((value) => value.trim().toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, "At least 8 characters")
  .max(128, "That password is too long")
  .refine((value) => /[a-zA-Z]/.test(value), "Include at least one letter")
  .refine((value) => /[0-9]/.test(value), "Include at least one number");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
  remember: z.boolean().optional(),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Tell us your name").max(80),
    email,
    password: passwordSchema,
    confirmPassword: z.string(),
    inviteToken: z.string().trim().max(64).optional(),
    acceptTerms: z.literal(true, { message: "Please accept the terms to continue" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
    token: z.string().min(10, "This reset link is invalid"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const verifyEmailSchema = z.object({ token: z.string().min(4) });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
