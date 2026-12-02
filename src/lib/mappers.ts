import type { PetDoc } from "@/models/pet.model";
import type { AppointmentDoc } from "@/models/appointment.model";
import type { VaccinationDoc } from "@/models/vaccination.model";
import type { DoctorDoc } from "@/models/doctor.model";
import type { CertificateDoc } from "@/models/certificate.model";
import type { FeedbackDoc } from "@/models/feedback.model";
import type {
  AppointmentDTO,
  CertificateDTO,
  DoctorDTO,
  FeedbackDTO,
  PetDTO,
  VaccinationDTO,
} from "@/types";

function unwrap(doc: unknown): Record<string, unknown> {
  if (
    doc &&
    typeof doc === "object" &&
    "toObject" in doc &&
    typeof (doc as { toObject?: unknown }).toObject === "function"
  ) {
    return (doc as { toObject: () => Record<string, unknown> }).toObject();
  }
  return doc as Record<string, unknown>;
}

export function toPetDTO(pet: PetDoc): PetDTO {
  const obj = unwrap(pet);
  return {
    id: String(obj._id),
    ownerId: String(obj.ownerId),
    name: obj.name as string,
    type: obj.type as PetDTO["type"],
    breed: obj.breed as string,
    age: obj.age as string,
    gender: obj.gender as PetDTO["gender"],
    weight: obj.weight as string,
    image: (obj.image as string) ?? "",
    createdAt: new Date(obj.createdAt as string).toISOString(),
  };
}

export function toAppointmentDTO(
  appointment: AppointmentDoc,
  petName?: string
): AppointmentDTO {
  const obj = unwrap(appointment);
  return {
    id: String(obj._id),
    ownerId: String(obj.ownerId),
    petId: String(obj.petId),
    petName,
    serviceName: obj.serviceName as string,
    appointmentType: obj.appointmentType as AppointmentDTO["appointmentType"],
    appointmentDate: obj.appointmentDate as string,
    timeSlot: obj.timeSlot as string,
    doctorId: (obj.doctorId as string) ?? "",
    doctorName: (obj.doctorName as string) ?? "",
    mode: (obj.mode as "video" | "in_clinic") ?? "in_clinic",
    slotId: (obj.slotId as string) ?? "",
    amount: (obj.amount as number) ?? 0,
    paymentMethod: (obj.paymentMethod as "razorpay" | "cod") ?? "cod",
    paymentStatus:
      (obj.paymentStatus as "pending" | "paid" | "not_required") ??
      "not_required",
    paymentId: (obj.paymentId as string) ?? "",
    notes: (obj.notes as string) ?? "",
    status: obj.status as AppointmentDTO["status"],
    createdAt: new Date(obj.createdAt as string).toISOString(),
  };
}

export function toDoctorDTO(
  doctor: DoctorDoc,
  stats?: {
    certificateCount?: number;
    rating?: number;
    ratingCount?: number;
    nearbyScore?: number;
  }
): DoctorDTO {
  const obj = unwrap(doctor);
  return {
    id: String(obj._id),
    doctorId: obj.doctorId as string,
    name: obj.name as string,
    qualification: obj.qualification as string,
    specialty: obj.specialty as string,
    experienceYears: (obj.experienceYears as number) ?? 0,
    image: (obj.image as string) ?? "",
    bio: (obj.bio as string) ?? "",
    clinicAddress: (obj.clinicAddress as string) ?? "",
    state: (obj.state as string) ?? "",
    city: (obj.city as string) ?? "",
    email: (obj.email as string) ?? "",
    certificateCount: stats?.certificateCount ?? 0,
    rating: stats?.rating ?? 0,
    ratingCount: stats?.ratingCount ?? 0,
    nearbyScore: stats?.nearbyScore ?? 0,
  };
}

export function toCertificateDTO(certificate: CertificateDoc): CertificateDTO {
  const obj = unwrap(certificate);
  return {
    id: String(obj._id),
    doctorId: String(obj.doctorId),
    ownerUserId: String(obj.ownerUserId),
    title: obj.title as string,
    issuingOrganization: obj.issuingOrganization as string,
    year: obj.year as string,
    image: (obj.image as string) ?? "",
    createdAt: new Date(obj.createdAt as string).toISOString(),
  };
}

export function toFeedbackDTO(feedback: FeedbackDoc): FeedbackDTO {
  const obj = unwrap(feedback);
  return {
    id: String(obj._id),
    ownerId: String(obj.ownerId),
    ownerName: (obj.ownerName as string) ?? "",
    appointmentId: (obj.appointmentId as string) ?? "",
    doctorId: (obj.doctorId as string) ?? "",
    doctorName: (obj.doctorName as string) ?? "",
    rating: (obj.rating as number) ?? 0,
    message: obj.message as string,
    createdAt: new Date(obj.createdAt as string).toISOString(),
  };
}

export function toVaccinationDTO(
  vaccination: VaccinationDoc,
  petName?: string
): VaccinationDTO {
  const obj = unwrap(vaccination);
  return {
    id: String(obj._id),
    ownerId: String(obj.ownerId),
    petId: String(obj.petId),
    petName,
    vaccineName: obj.vaccineName as string,
    vaccinationDate: obj.vaccinationDate as string,
    nextDueDate: obj.nextDueDate as string,
    notes: (obj.notes as string) ?? "",
    createdAt: new Date(obj.createdAt as string).toISOString(),
  };
}
