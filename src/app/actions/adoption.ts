"use server";

import { revalidatePath } from "next/cache";
import { Adoption } from "@/models/adoption.model";
import {
  adoptionInquirySchema,
  adoptionSchema,
} from "@/lib/validations/community";
import { requireUser } from "@/lib/session";
import { isAdminEmail } from "@/lib/roles";
import { toAdoptionDTO } from "@/lib/mappers";
import type { AdoptionDTO, ActionResult } from "@/types";

/** Publish a pet for adoption. */
export async function createAdoptionListing(
  input: unknown
): Promise<ActionResult<AdoptionDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = adoptionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid listing details.",
    };
  }

  const listing = await Adoption.create({
    ...parsed.data,
    createdByUserId: user.id,
    createdByName: user.name ?? "",
  });
  revalidatePath("/adoption");
  revalidatePath("/admin/adoption");
  return { success: true, data: toAdoptionDTO(listing) };
}

/** Edit a listing — its author or the admin. */
export async function updateAdoptionListing(
  id: string,
  input: unknown
): Promise<ActionResult<AdoptionDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = adoptionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid listing details.",
    };
  }

  const listing = await Adoption.findById(id);
  if (!listing) return { success: false, error: "Listing not found." };
  if (listing.createdByUserId !== user.id && !isAdminEmail(user.email)) {
    return { success: false, error: "You cannot edit this listing." };
  }

  listing.set({ ...parsed.data });
  await listing.save();
  revalidatePath("/adoption");
  revalidatePath("/admin/adoption");
  return { success: true, data: toAdoptionDTO(listing) };
}

/** Mark a pet as adopted / available again. */
export async function setAdoptionStatus(
  id: string,
  status: "available" | "adopted"
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const listing = await Adoption.findById(id);
  if (!listing) return { success: false, error: "Listing not found." };
  if (listing.createdByUserId !== user.id && !isAdminEmail(user.email)) {
    return { success: false, error: "You cannot change this listing." };
  }

  listing.status = status;
  await listing.save();
  revalidatePath("/adoption");
  revalidatePath("/admin/adoption");
  return { success: true };
}

/** Delete a listing — its author or the admin. */
export async function deleteAdoptionListing(id: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const listing = await Adoption.findById(id);
  if (!listing) return { success: false, error: "Listing not found." };
  if (listing.createdByUserId !== user.id && !isAdminEmail(user.email)) {
    return { success: false, error: "You cannot delete this listing." };
  }

  await Adoption.deleteOne({ _id: id });
  revalidatePath("/adoption");
  revalidatePath("/admin/adoption");
  return { success: true };
}

/** Send an adoption inquiry to the person who listed the pet. */
export async function inquireAdoption(
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = adoptionInquirySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid inquiry.",
    };
  }

  const listing = await Adoption.findById(parsed.data.listingId);
  if (!listing) return { success: false, error: "Listing not found." };
  if (listing.createdByUserId === user.id) {
    return { success: false, error: "This is your own listing." };
  }

  listing.inquiries.push({
    userId: user.id,
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone ?? "",
    message: parsed.data.message,
    createdAt: new Date(),
  });
  await listing.save();
  revalidatePath("/adoption");
  revalidatePath("/admin/adoption");
  return { success: true };
}
