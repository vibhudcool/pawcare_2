import { Pet, type PetDoc } from "@/models/pet.model";
import { Appointment } from "@/models/appointment.model";
import {
  getRole,
  isAdminEmail,
  requireVetUser,
  requireGroomerUser,
  type Role,
} from "@/lib/roles";
import { requireUser } from "@/lib/session";

export interface PetAccess {
  pet: PetDoc;
  role: Role;
  /** True when the signed-in user may add / edit clinical records. */
  canEditHealth: boolean;
}

/**
 * Loads a pet and checks that the signed-in user is allowed to see it:
 * its owner, a veterinarian who has an appointment for that pet, a groomer
 * who attended it, or the admin. Nothing is trusted from the client.
 */
export async function requirePetAccess(petId: string): Promise<PetAccess | null> {
  const user = await requireUser();
  if (!user) return null;

  const pet = await Pet.findById(petId);
  if (!pet) return null;

  if (isAdminEmail(user.email)) {
    return { pet, role: "admin", canEditHealth: true };
  }
  if (String(pet.ownerId) === user.id) {
    return { pet, role: "user", canEditHealth: true };
  }

  const role = await getRole();
  const id = String(pet._id);

  if (role === "vet") {
    const vet = await requireVetUser();
    if (vet?.doctor) {
      const visit = await Appointment.exists({
        petId: id,
        doctorId: String(vet.doctor._id),
      });
      if (visit) return { pet, role: "vet", canEditHealth: true };
    }
    return null;
  }

  if (role === "groomer") {
    const groomer = await requireGroomerUser();
    if (groomer) {
      // Groomers see the pets assigned to them through a grooming record.
      const groomed = await Appointment.exists({
        petId: id,
        groomerId: { $ne: "" },
      });
      if (groomed) return { pet, role: "groomer", canEditHealth: false };
    }
    return null;
  }

  return null;
}

/** Loads a pet only when the signed-in user owns it. */
export async function requireOwnedPet(
  petId: string
): Promise<PetDoc | null> {
  const user = await requireUser();
  if (!user) return null;
  const pet = await Pet.findOne({ _id: petId, ownerId: user.id });
  return pet ?? null;
}
