import { GROOMING_PACKAGES, VETERINARY_SERVICE } from "@/lib/constants";

/** The price of a service, in rupees. */
export function priceForService(serviceName: string): number {
  const pkg = GROOMING_PACKAGES.find((item) => item.name === serviceName);
  if (pkg) return pkg.price;
  return VETERINARY_SERVICE.price;
}
