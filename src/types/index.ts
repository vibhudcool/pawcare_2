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
  appointmentType: "grooming" | "veterinary";
  appointmentDate: string;
  timeSlot: string;
  doctorId?: string;
  doctorName?: string;
  mode?: "video" | "in_clinic";
  slotId?: string;
  amount?: number;
  paymentMethod?: "razorpay" | "cod";
  paymentStatus?: "pending" | "paid" | "not_required";
  paymentId?: string;
  notes: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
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
  createdAt: string;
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
