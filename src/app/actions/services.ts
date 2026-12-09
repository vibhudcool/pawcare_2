"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Service } from "@/models/service.model";
import { requireUser } from "@/lib/session";
import { isAdminEmail } from "@/lib/roles";
import { toServiceDTO } from "@/lib/services";
import type { ActionResult, ServiceDTO } from "@/types";

const serviceInput = z.object({
  name: z.string().min(1, "Name is required").max(120),
  price: z.coerce.number().min(0, "Price cannot be negative").max(100000),
  duration: z.string().max(40).optional().default(""),
  description: z.string().max(400).optional().default(""),
  image: z.string().max(500).optional().default(""),
  active: z.boolean().optional().default(true),
});

/** Admin: create a new service. */
export async function createService(
  input: unknown
): Promise<ActionResult<ServiceDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };
  if (!isAdminEmail(user.email)) {
    return { success: false, error: "Only the admin can manage services." };
  }

  const parsed = serviceInput.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid service details.",
    };
  }

  const slug = parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const existing = await Service.findOne({ id: slug });
  if (existing) {
    return { success: false, error: "A service with that name already exists." };
  }

  const service = await Service.create({ ...parsed.data, id: slug, kind: "grooming" });
  revalidatePath("/admin/services");
  revalidatePath("/dashboard/services");
  revalidatePath("/dashboard/appointments/new");
  return { success: true, data: toServiceDTO(service) };
}

/** Admin: update a service's price / details. */
export async function updateService(
  id: string,
  input: unknown
): Promise<ActionResult<ServiceDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };
  if (!isAdminEmail(user.email)) {
    return { success: false, error: "Only the admin can manage services." };
  }

  const parsed = serviceInput.partial().safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid service details.",
    };
  }

  const service = await Service.findById(id);
  if (!service) return { success: false, error: "Service not found." };

  service.set(parsed.data);
  await service.save();
  revalidatePath("/admin/services");
  revalidatePath("/dashboard/services");
  revalidatePath("/dashboard/appointments/new");
  return { success: true, data: toServiceDTO(service) };
}

/** Admin: hide a service from the booking flow (or bring it back). */
export async function setServiceActive(
  id: string,
  active: boolean
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };
  if (!isAdminEmail(user.email)) {
    return { success: false, error: "Only the admin can manage services." };
  }

  const service = await Service.findById(id);
  if (!service) return { success: false, error: "Service not found." };
  service.active = active;
  await service.save();
  revalidatePath("/admin/services");
  revalidatePath("/dashboard/services");
  return { success: true };
}
