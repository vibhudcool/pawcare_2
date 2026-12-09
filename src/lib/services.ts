import { Service, type ServiceDoc } from "@/models/service.model";
import { ALL_SERVICES } from "@/lib/constants";
import type { ServiceDTO } from "@/types";

let lastSeededAt = 0;
const SEED_INTERVAL_MS = 5 * 60 * 1000;

/** Create any missing service documents. Safe to call on every request. */
export async function ensureServicesSeeded(force = false): Promise<void> {
  const now = Date.now();
  if (!force && now - lastSeededAt < SEED_INTERVAL_MS) return;
  lastSeededAt = now;

  for (const [index, service] of ALL_SERVICES.entries()) {
    await Service.updateOne(
      { id: service.id },
      {
        $setOnInsert: {
          id: service.id,
          name: service.name,
          kind: service.id === "veterinary"
            ? "veterinary"
            : service.id === "wellness"
              ? "wellness"
              : service.id === "boarding"
                ? "boarding"
                : "grooming",
          price: service.price,
          duration: service.duration,
          description: service.description ?? "",
          services: (service as { services?: string[] }).services ?? [],
          image: (service as { image?: string }).image ?? "",
          popular: Boolean((service as { popular?: boolean }).popular),
          sortOrder: index,
        },
      },
      { upsert: true }
    );
  }
}

/** Every active service, in display order. */
export async function listServices(): Promise<ServiceDoc[]> {
  await ensureServicesSeeded();
  return Service.find({ active: true }).sort({ sortOrder: 1, name: 1 });
}

/** The current price of a service (falls back to the built-in list). */
export async function priceForService(serviceName: string): Promise<number> {
  await ensureServicesSeeded();
  const service = await Service.findOne({ name: serviceName }).lean();
  if (service && typeof service.price === "number") return service.price;
  const fallback = ALL_SERVICES.find((item) => item.name === serviceName);
  return fallback?.price ?? 0;
}

/** A service by its public id (e.g. "premium"). */
export async function serviceById(id: string) {
  await ensureServicesSeeded();
  return Service.findOne({ id }).lean();
}

export function toServiceDTO(service: ServiceDoc) {
  return {
    id: String(service._id),
    slug: service.id,
    name: service.name,
    kind: service.kind,
    price: service.price,
    duration: service.duration,
    description: service.description,
    services: Array.isArray(service.services) ? service.services : [],
    image: service.image,
    popular: service.popular,
    active: service.active,
    sortOrder: service.sortOrder,
  } satisfies ServiceDTO;
}

export type { ServiceDoc };
