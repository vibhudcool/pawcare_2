import type { PetDoc } from "@/models/pet.model";
import type { AppointmentDoc } from "@/models/appointment.model";
import type { VaccinationDoc } from "@/models/vaccination.model";
import type { DoctorDoc } from "@/models/doctor.model";
import type { CertificateDoc } from "@/models/certificate.model";
import type { FeedbackDoc } from "@/models/feedback.model";
import type { HealthRecordDoc } from "@/models/health-record.model";
import type { ReminderDoc } from "@/models/reminder.model";
import type { MeasurementDoc } from "@/models/measurement.model";
import type { GroomingRecordDoc } from "@/models/grooming-record.model";
import type { LostFoundDoc } from "@/models/lost-found.model";
import type { AdoptionDoc } from "@/models/adoption.model";
import type { GroomerDoc } from "@/models/groomer.model";
import type {
  AdoptionDTO,
  AppointmentDTO,
  CertificateDTO,
  DoctorDTO,
  FeedbackDTO,
  GroomerDTO,
  GroomingRecordDTO,
  HealthRecordDTO,
  LostFoundDTO,
  MeasurementDTO,
  PetDTO,
  ReminderDTO,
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
    groomerId: (obj.groomerId as string) ?? "",
    groomerName: (obj.groomerName as string) ?? "",
    reason: (obj.reason as string) ?? "",
    rescheduledFrom: (obj.rescheduledFrom as string) ?? "",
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
    autoCancelled: Boolean(obj.autoCancelled),
    expiredAt: obj.expiredAt ? new Date(obj.expiredAt as string).toISOString() : null,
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
    createdByName: (obj.createdByName as string) ?? "",
    createdAt: new Date(obj.createdAt as string).toISOString(),
  };
}

export function toHealthRecordDTO(
  record: HealthRecordDoc,
  petName?: string
): HealthRecordDTO {
  const obj = unwrap(record);
  return {
    id: String(obj._id),
    ownerId: String(obj.ownerId),
    petId: String(obj.petId),
    petName,
    type: obj.type as string,
    title: obj.title as string,
    description: (obj.description as string) ?? "",
    recordDate: obj.recordDate as string,
    nextDueDate: (obj.nextDueDate as string) ?? "",
    attachments: Array.isArray(obj.attachments)
      ? (obj.attachments as { name: string; url: string }[])
      : [],
    createdByName: (obj.createdByName as string) ?? "",
    createdAt: new Date(obj.createdAt as string).toISOString(),
  };
}

export function toReminderDTO(reminder: ReminderDoc, petName?: string): ReminderDTO {
  const obj = unwrap(reminder);
  return {
    id: String(obj._id),
    ownerId: String(obj.ownerId),
    petId: String(obj.petId),
    petName,
    category: obj.category as string,
    title: obj.title as string,
    notes: (obj.notes as string) ?? "",
    dueDate: obj.dueDate as string,
    status: obj.status as "pending" | "completed",
    createdAt: new Date(obj.createdAt as string).toISOString(),
  };
}

export function toMeasurementDTO(measurement: MeasurementDoc): MeasurementDTO {
  const obj = unwrap(measurement);
  return {
    id: String(obj._id),
    petId: String(obj.petId),
    weight: Number(obj.weight),
    height: obj.height === null || obj.height === undefined ? null : Number(obj.height),
    measuredDate: obj.measuredDate as string,
    notes: (obj.notes as string) ?? "",
  };
}

export function toGroomingRecordDTO(
  record: GroomingRecordDoc,
  petName?: string
): GroomingRecordDTO {
  const obj = unwrap(record);
  return {
    id: String(obj._id),
    ownerId: String(obj.ownerId),
    petId: String(obj.petId),
    petName,
    appointmentId: (obj.appointmentId as string) ?? "",
    serviceName: obj.serviceName as string,
    groomerName: (obj.groomerName as string) ?? "",
    serviceDate: obj.serviceDate as string,
    notes: (obj.notes as string) ?? "",
    beforeImage: (obj.beforeImage as string) ?? "",
    afterImage: (obj.afterImage as string) ?? "",
    rating: Number(obj.rating ?? 0),
    review: (obj.review as string) ?? "",
    createdAt: new Date(obj.createdAt as string).toISOString(),
  };
}

export function toLostFoundDTO(report: LostFoundDoc): LostFoundDTO {
  const obj = unwrap(report);
  return {
    id: String(obj._id),
    reporterId: String(obj.reporterId),
    reporterName: obj.reporterName as string,
    status: obj.status as LostFoundDTO["status"],
    petName: (obj.petName as string) ?? "",
    type: obj.type as LostFoundDTO["type"],
    breed: (obj.breed as string) ?? "",
    color: (obj.color as string) ?? "",
    gender: obj.gender as LostFoundDTO["gender"],
    lastSeenDate: (obj.lastSeenDate as string) ?? "",
    location: obj.location as string,
    city: (obj.city as string) ?? "",
    state: (obj.state as string) ?? "",
    description: (obj.description as string) ?? "",
    image: (obj.image as string) ?? "",
    contactName: (obj.contactName as string) ?? "",
    contactPhone: (obj.contactPhone as string) ?? "",
    contactEmail: (obj.contactEmail as string) ?? "",
    createdAt: new Date(obj.createdAt as string).toISOString(),
  };
}

export function toAdoptionDTO(listing: AdoptionDoc): AdoptionDTO {
  const obj = unwrap(listing);
  return {
    id: String(obj._id),
    createdByUserId: String(obj.createdByUserId),
    createdByName: (obj.createdByName as string) ?? "",
    status: obj.status as AdoptionDTO["status"],
    petName: obj.petName as string,
    type: obj.type as AdoptionDTO["type"],
    breed: (obj.breed as string) ?? "",
    age: (obj.age as string) ?? "",
    gender: obj.gender as AdoptionDTO["gender"],
    description: (obj.description as string) ?? "",
    image: (obj.image as string) ?? "",
    city: (obj.city as string) ?? "",
    state: (obj.state as string) ?? "",
    inquiryCount: Array.isArray(obj.inquiries) ? obj.inquiries.length : 0,
    createdAt: new Date(obj.createdAt as string).toISOString(),
  };
}

export function toGroomerDTO(groomer: GroomerDoc): GroomerDTO {
  const obj = unwrap(groomer);
  return {
    id: String(obj._id),
    name: obj.name as string,
    email: (obj.email as string) ?? "",
    phone: (obj.phone as string) ?? "",
    bio: (obj.bio as string) ?? "",
    specialties: Array.isArray(obj.specialties) ? (obj.specialties as string[]) : [],
    image: (obj.image as string) ?? "",
    active: Boolean(obj.active),
  };
}
