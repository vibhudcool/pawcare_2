import { Doctor, type DoctorDoc } from "@/models/doctor.model";
import { Certificate } from "@/models/certificate.model";
import { Feedback } from "@/models/feedback.model";
import { toDoctorDTO } from "@/lib/mappers";
import { ensureDoctorSlots } from "@/lib/slots";
import { nearbyScore, type Place } from "@/lib/location";
import type { DoctorDTO } from "@/types";

/**
 * The three veterinarians pet owners can pick from.
 * They are inserted into MongoDB the first time they are needed, so a fresh
 * project works with zero setup. Emails double as the vet login accounts.
 */
export const DOCTOR_SEED: {
  doctorId: string;
  name: string;
  qualification: string;
  specialty: string;
  experienceYears: number;
  image: string;
  bio: string;
  clinicAddress: string;
  city: string;
  state: string;
  email: string;
}[] = [
  {
    doctorId: "VET-101",
    name: "Dr. Ananya Sharma",
    qualification: "B.V.Sc & A.H., M.V.Sc (Surgery)",
    specialty: "Surgery & Orthopaedics",
    experienceYears: 9,
    image: "/images/doctor-sharma.jpg",
    bio: "Loves complicated surgeries and calm recoveries. Known for gentle handling of nervous pets.",
    clinicAddress: "42 Green Avenue, near Clock Tower",
    city: "Phagwara",
    state: "Punjab",
    email: "dr.sharma@pawcare.in",
  },
  {
    doctorId: "VET-102",
    name: "Dr. Rohan Verma",
    qualification: "B.V.Sc & A.H., Diploma in Dermatology",
    specialty: "Skin & Coat Care",
    experienceYears: 7,
    image: "/images/doctor-verma.jpg",
    bio: "Skin, coat and allergy specialist. Believes most itching has a simple fix — and a good shampoo.",
    clinicAddress: "8 Model Town, Old Court Road",
    city: "Jalandhar",
    state: "Punjab",
    email: "dr.verma@pawcare.in",
  },
  {
    doctorId: "VET-103",
    name: "Dr. Harpreet Singh",
    qualification: "B.V.Sc & A.H., M.V.Sc (Medicine)",
    specialty: "Internal Medicine & Vaccination",
    experienceYears: 15,
    image: "/images/doctor-singh.jpg",
    bio: "Senior physician who has treated over 8,000 pets. Vaccination and preventive care are his passion.",
    clinicAddress: "17 Civil Lines, Sanganer",
    city: "Jaipur",
    state: "Rajasthan",
    email: "dr.singh@pawcare.in",
  },
];

/** Create any missing doctor profiles. Safe to call on every request. */
// Seeding runs at most once every 5 minutes — it is 6 writes per call, and
// the demo doctors only need to exist once.
let lastSeededAt = 0;
const SEED_INTERVAL_MS = 5 * 60 * 1000;

export async function ensureDoctorsSeeded(force = false): Promise<void> {
  const now = Date.now();
  if (!force && now - lastSeededAt < SEED_INTERVAL_MS) return;
  lastSeededAt = now;

  for (const doctor of DOCTOR_SEED) {
    await Doctor.updateOne(
      { doctorId: doctor.doctorId },
      { $setOnInsert: doctor },
      { upsert: true }
    );

    // Fill the clinic location once for doctors created before this field
    // existed — never overwrite a vet's own edits.
    await Doctor.updateOne(
      {
        doctorId: doctor.doctorId,
        $or: [{ city: { $exists: false } }, { city: "" }],
      },
      {
        $set: {
          clinicAddress: doctor.clinicAddress,
          city: doctor.city,
          state: doctor.state,
        },
      }
    );
  }
}

/** All doctors, newest first. */
export async function listDoctors(): Promise<DoctorDoc[]> {
  await ensureDoctorsSeeded();
  const doctors = await Doctor.find().sort({ doctorId: 1 });
  for (const doctor of doctors) {
    await ensureDoctorSlots(String(doctor._id));
  }
  return doctors;
}

/** Next available doctor code, e.g. "VET-104". */
export async function nextDoctorCode(): Promise<string> {
  await ensureDoctorsSeeded();
  const doctors = await Doctor.find().select("doctorId");
  const numbers = doctors
    .map((doctor) => Number(doctor.doctorId.replace(/\D/g, "")))
    .filter((value) => Number.isFinite(value));
  const next = (numbers.length ? Math.max(...numbers) : 100) + 1;
  return `VET-${next}`;
}

/**
 * Doctors with their certificate count and average rating, ready for the UI.
 */
export async function listDoctorsWithStats(
  user?: Place
): Promise<DoctorDTO[]> {
  const doctors = await listDoctors();
  const ids = doctors.map((doctor) => String(doctor._id));

  const [certificateRows, ratingRows] = await Promise.all([
    Certificate.aggregate<{ _id: string; count: number }>([
      { $match: { doctorId: { $in: ids } } },
      { $group: { _id: "$doctorId", count: { $sum: 1 } } },
    ]),
    Feedback.aggregate<{ _id: string; rating: number; count: number }>([
      { $match: { doctorId: { $in: ids } } },
      {
        $group: {
          _id: "$doctorId",
          rating: { $avg: "$rating" },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const certificates = new Map(certificateRows.map((row) => [row._id, row.count]));
  const ratings = new Map(
    ratingRows.map((row) => [row._id, { rating: row.rating, count: row.count }])
  );

  return doctors.map((doctor) => {
    const id = String(doctor._id);
    const rating = ratings.get(id);
    return toDoctorDTO(doctor, {
      certificateCount: certificates.get(id) ?? 0,
      rating: rating ? Math.round(rating.rating * 10) / 10 : 0,
      ratingCount: rating?.count ?? 0,
      nearbyScore: user
        ? nearbyScore(user, { state: doctor.state, city: doctor.city })
        : 0,
    });
  });
}
