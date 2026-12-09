export interface Place {
  state?: string;
  city?: string;
}

function normalize(value: string | undefined | null): string {
  return (value ?? "").trim().toLowerCase();
}

/**
 * How close a doctor is to a pet owner.
 * 2 = same city, 1 = same state, 0 = different state / unknown.
 */
export function nearbyScore(user: Place, doctor: Place): number {
  const userCity = normalize(user.city);
  const userState = normalize(user.state);
  if (!userCity && !userState) return 0;

  const doctorCity = normalize(doctor.city);
  const doctorState = normalize(doctor.state);

  if (userCity && doctorCity && userCity === doctorCity) return 2;
  if (userState && doctorState && userState === doctorState) return 1;
  return 0;
}

export function isNearby(user: Place, doctor: Place): boolean {
  return nearbyScore(user, doctor) > 0;
}

/** Short label shown on the doctor card, e.g. "Phagwara, Punjab". */
export function placeLabel(place: Place): string {
  const city = (place.city ?? "").trim();
  const state = (place.state ?? "").trim();
  if (city && state) return `${city}, ${state}`;
  return city || state;
}
