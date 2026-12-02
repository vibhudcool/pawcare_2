import { z } from "zod";

const urlRegex = /^https?:\/\/.+/;

export const certificateSchema = z.object({
  title: z
    .string()
    .min(3, "Please enter the certificate title")
    .max(160, "Title is too long"),
  issuingOrganization: z
    .string()
    .min(2, "Please enter the issuing organisation")
    .max(160, "Organisation name is too long"),
  year: z
    .string()
    .regex(/^\d{4}$/, "Enter a 4-digit year, e.g. 2021")
    .refine((year) => {
      const value = Number(year);
      const current = new Date().getFullYear();
      return value >= 1950 && value <= current + 1;
    }, "Please enter a valid year"),
  image: z
    .string()
    .optional()
    .refine((value) => !value || urlRegex.test(value), {
      message: "Please enter a valid image URL",
    }),
});

export type CertificateInput = z.infer<typeof certificateSchema>;
