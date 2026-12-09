export type PetType = "Dog" | "Cat" | "Other";
export type PetGender = "Male" | "Female";

export interface PetDTO {
  id: string;
  ownerId: string;
  name: string;
  type: PetType;
  breed: string;
  age: string;
  gender: PetGender;
  weight: string;
  image: string;
  createdAt: string;
}

export interface AppointmentDTO {
  id: string;
  ownerId: string;
  petId: string;
  petName?: string;
  serviceName: string;
  appointmentType: "grooming" | "veterinary" | "wellness" | "boarding";
  appointmentDate: string;
  timeSlot: string;
  doctorId?: string;
  doctorName?: string;
  groomerId?: string;
  groomerName?: string;
  reason?: string;
  rescheduledFrom?: string;
  mode?: "video" | "in_clinic";
  slotId?: string;
  amount?: number;
  paymentMethod?: "razorpay" | "cod";
  paymentStatus?: "pending" | "paid" | "not_required";
  paymentId?: string;
  notes: string;
  status: "pending" | "confirmed" | "in_progress" | "completed" | "cancelled";
  /** True when the slot passed and the booking was cancelled automatically. */
  autoCancelled?: boolean;
  expiredAt?: string | null;
  createdAt: string;
}

export interface NotificationDTO {
  id: string;
  type: "status" | "rating_request" | "payment" | "welcome";
  title: string;
  message: string;
  appointmentId: string;
  doctorId: string;
  doctorName: string;
  isRead: boolean;
  createdAt: string;
}

export interface SlotDTO {
  id: string;
  date: string;
  time: string;
  mode: "video" | "in_clinic";
  isBooked: boolean;
}

export interface DoctorSlotGroup {
  date: string;
  slots: SlotDTO[];
}

export interface DoctorDTO {
  id: string;
  doctorId: string;
  name: string;
  qualification: string;
  specialty: string;
  experienceYears: number;
  image: string;
  bio: string;
  clinicAddress: string;
  state: string;
  city: string;
  email: string;
  certificateCount: number;
  rating: number;
  ratingCount: number;
  nearbyScore: number;
}

export interface CertificateDTO {
  id: string;
  doctorId: string;
  ownerUserId: string;
  title: string;
  issuingOrganization: string;
  year: string;
  image: string;
  createdAt: string;
}

export interface FeedbackDTO {
  id: string;
  ownerId: string;
  ownerName: string;
  appointmentId: string;
  doctorId: string;
  doctorName: string;
  rating: number;
  message: string;
  createdAt: string;
}

export interface VaccinationDTO {
  id: string;
  ownerId: string;
  petId: string;
  petName?: string;
  vaccineName: string;
  vaccinationDate: string;
  nextDueDate: string;
  notes: string;
  createdByName?: string;
  createdAt: string;
}

export interface HealthRecordDTO {
  id: string;
  ownerId: string;
  petId: string;
  petName?: string;
  type: string;
  title: string;
  description: string;
  recordDate: string;
  nextDueDate: string;
  attachments: { name: string; url: string }[];
  createdByName: string;
  createdAt: string;
}

export interface ReminderDTO {
  id: string;
  ownerId: string;
  petId: string;
  petName?: string;
  category: string;
  title: string;
  notes: string;
  dueDate: string;
  status: "pending" | "completed";
  createdAt: string;
}

export interface MeasurementDTO {
  id: string;
  petId: string;
  weight: number;
  height: number | null;
  measuredDate: string;
  notes: string;
}

export interface GroomingRecordDTO {
  id: string;
  ownerId: string;
  petId: string;
  petName?: string;
  appointmentId: string;
  serviceName: string;
  groomerName: string;
  serviceDate: string;
  notes: string;
  beforeImage: string;
  afterImage: string;
  rating: number;
  review: string;
  createdAt: string;
}

export interface LostFoundDTO {
  id: string;
  reporterId: string;
  reporterName: string;
  status: "missing" | "found" | "resolved";
  petName: string;
  type: "Dog" | "Cat" | "Other";
  breed: string;
  color: string;
  gender: "Male" | "Female" | "Unknown";
  lastSeenDate: string;
  location: string;
  city: string;
  state: string;
  description: string;
  image: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  createdAt: string;
}

export interface AdoptionDTO {
  id: string;
  createdByUserId: string;
  createdByName: string;
  status: "available" | "adopted";
  petName: string;
  type: "Dog" | "Cat" | "Other";
  breed: string;
  age: string;
  gender: "Male" | "Female" | "Unknown";
  description: string;
  image: string;
  city: string;
  state: string;
  inquiryCount: number;
  createdAt: string;
}

export interface ServiceDTO {
  id: string;
  slug: string;
  name: string;
  kind: "grooming" | "veterinary" | "wellness" | "boarding";
  price: number;
  duration: string;
  description: string;
  services: string[];
  image: string;
  popular: boolean;
  active: boolean;
  sortOrder: number;
}

export interface GroomerDTO {
  id: string;
  name: string;
  email: string;
  phone: string;
  bio: string;
  specialties: string[];
  image: string;
  active: boolean;
}

export interface SessionUserDTO {
  id: string;
  name: string;
  email: string;
  image: string;
  emailVerified: boolean;
  createdAt: string;
}

/** Standard result shape returned by server actions to client forms. */
export type ActionResult<T = unknown> =
  | { success: true; data?: T }
  | { success: false; error: string };
