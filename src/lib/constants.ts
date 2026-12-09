import {
  Award,
  BarChart3,
  Bath,
  BedDouble,
  Bone,
  CalendarDays,
  CalendarPlus,
  CreditCard,
  HeartPulse,
  LayoutDashboard,
  PawPrint,
  Scissors,
  MessageSquareHeart,
  Search,
  Sparkles,
  Stethoscope,
  Syringe,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface GroomingPackage {
  id: string;
  name: string;
  price: number;
  duration: string;
  description: string;
  services: string[];
  image: string;
  icon: LucideIcon;
  popular?: boolean;
}

export const GROOMING_PACKAGES: GroomingPackage[] = [
  {
    id: "basic",
    name: "Basic Grooming",
    price: 499,
    duration: "≈ 45 min",
    description:
      "A refreshing clean-up that keeps your pet fresh, tidy and smelling great.",
    image: "/images/service-basic.jpg",
    icon: Bath,
    services: [
      "Bathing with gentle pet shampoo",
      "Shampoo cleaning & thorough rinse",
      "Basic brushing & de-shedding",
    ],
  },
  {
    id: "premium",
    name: "Premium Grooming",
    price: 999,
    duration: "≈ 90 min",
    popular: true,
    description:
      "A full styling session for pets who love to look — and feel — their best.",
    image: "/images/service-premium.jpg",
    icon: Scissors,
    services: [
      "Everything in Basic Grooming",
      "Breed-specific hair trimming",
      "Nail clipping & filing",
      "Ear cleaning & plucking",
    ],
  },
  {
    id: "complete",
    name: "Complete Pet Care",
    price: 1799,
    duration: "≈ 2 hours",
    description:
      "Our most complete package — full grooming, hygiene care and extra TLC in one visit.",
    image: "/images/service-complete.jpg",
    icon: Sparkles,
    services: [
      "Everything in Premium Grooming",
      "Full grooming session",
      "Additional hygiene care (teeth & eyes)",
      "Relaxing spa finish",
    ],
  },
];

export const VETERINARY_SERVICE = {
  id: "veterinary",
  name: "Veterinary Consultation",
  price: 499,
  duration: "≈ 30 min",
  icon: Stethoscope,
  description:
    "A routine health check-up for your pet with a certified veterinarian.",
};

export const WELLNESS_SERVICE = {
  id: "wellness",
  name: "Wellness Checkup",
  price: 799,
  duration: "≈ 60 min",
  icon: HeartPulse,
  description:
    "A preventative wellness session — weight, coat, skin and general fitness.",
};

export const BOARDING_SERVICE = {
  id: "boarding",
  name: "Pet Boarding (per night)",
  price: 649,
  duration: "per night",
  icon: BedDouble,
  description:
    "Safe, supervised overnight stays with feeding, walks and play time.",
};

/** Every bookable service, in display order. */
export const ALL_SERVICES = [
  ...GROOMING_PACKAGES,
  VETERINARY_SERVICE,
  WELLNESS_SERVICE,
  BOARDING_SERVICE,
];

export const TIME_SLOTS = [
  "09:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
];

export const DASHBOARD_NAV: { href: string; label: string; icon: LucideIcon }[] =
  [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/pets", label: "My Pets", icon: PawPrint },
    { href: "/dashboard/services", label: "Services", icon: Scissors },
    { href: "/dashboard/appointments", label: "Appointments", icon: CalendarDays },
    { href: "/dashboard/reminders", label: "Reminders", icon: Syringe },
    { href: "/dashboard/grooming", label: "Grooming History", icon: Sparkles },
    { href: "/dashboard/consultations", label: "Online Consult", icon: HeartPulse },
    { href: "/dashboard/nutrition", label: "Nutrition Guide", icon: Bone },
    { href: "/dashboard/lost-found", label: "Lost & Found", icon: Search },
    { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  ];

export const VET_NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/vet", label: "Overview", icon: LayoutDashboard },
  { href: "/vet/appointments", label: "My Appointments", icon: CalendarDays },
  { href: "/vet/pets", label: "Pet Records", icon: PawPrint },
  { href: "/vet/slots", label: "Free Slots", icon: CalendarPlus },
  { href: "/vet/certificates", label: "Certificates", icon: Award },
];

export const GROOMER_NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/groomer", label: "Overview", icon: LayoutDashboard },
  { href: "/groomer/appointments", label: "My Appointments", icon: CalendarDays },
  { href: "/groomer/pets", label: "Pet Profiles", icon: PawPrint },
  { href: "/groomer/grooming", label: "Grooming Records", icon: Sparkles },
];

export const ADMIN_NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/services", label: "Services & Pricing", icon: Scissors },
  { href: "/admin/groomers", label: "Groomers", icon: Sparkles },
  { href: "/admin/adoption", label: "Adoption", icon: PawPrint },
  { href: "/admin/feedback", label: "Reviews", icon: MessageSquareHeart },
];

export const SITE_NAV: { href: string; label: string }[] = [
  { href: "/#home", label: "Home" },
  { href: "/#services", label: "Services" },
  { href: "/#about", label: "About Us" },
  { href: "/#contact", label: "Contact" },
];
