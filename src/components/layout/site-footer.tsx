import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { GROOMING_PACKAGES } from "@/lib/constants";

const EXPLORE = [
  { href: "/#home", label: "Home" },
  { href: "/#services", label: "Services" },
  { href: "/#about", label: "About Us" },
  { href: "/#team", label: "Our Team" },
  { href: "/#contact", label: "Contact" },
];

export function SiteFooter() {
  return (
    <footer id="contact" className="bg-burgundy text-burgundy-foreground">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed text-burgundy-foreground/75">
              Gentle grooming and caring vet visits for your furry family
              members — booked in a couple of taps, remembered forever.
            </p>
          </div>

          <div>
            <h3 className="mb-4 font-display text-sm uppercase tracking-[0.2em] text-burgundy">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              {EXPLORE.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-burgundy-foreground/80 transition-colors hover:text-burgundy"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/dashboard"
                  className="text-burgundy-foreground/80 transition-colors hover:text-burgundy"
                >
                  Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 font-display text-sm uppercase tracking-[0.2em] text-burgundy">
              Services
            </h3>
            <ul className="space-y-2.5 text-sm">
              {GROOMING_PACKAGES.map((pkg) => (
                <li key={pkg.id}>
                  <Link
                    href="/dashboard/services"
                    className="text-burgundy-foreground/80 transition-colors hover:text-burgundy"
                  >
                    {pkg.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/dashboard/services"
                  className="text-burgundy-foreground/80 transition-colors hover:text-burgundy"
                >
                  Veterinary Consultation
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 font-display text-sm uppercase tracking-[0.2em] text-burgundy">
              Contact
            </h3>
            <ul className="space-y-3 text-sm text-burgundy-foreground/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" />
                123 Pet Street, Model Town, Phagwara, Punjab 144401
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-burgundy" />
                +91 98765 43210
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-burgundy" />
                hello@pawcare.in
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-burgundy-foreground/20 pt-6 text-xs text-burgundy-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} PawCare. All rights reserved.</p>
          <p>Made with care for happy pets and their humans.</p>
        </div>
      </div>
    </footer>
  );
}
