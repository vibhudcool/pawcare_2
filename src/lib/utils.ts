import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function initials(name?: string | null): string {
  if (!name) return "♡";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function displayName(profile?: { nickname?: string | null; fullName?: string } | null, fallback = "You"): string {
  return profile?.nickname?.trim() || profile?.fullName?.trim() || fallback;
}

export function truncate(value: string, length = 120): string {
  if (value.length <= length) return value;
  return `${value.slice(0, length - 1).trimEnd()}…`;
}

export function avatarGradient(seed: string): string {
  const palettes = [
    "from-rose-300 to-purple-300",
    "from-rose-200 to-amber-200",
    "from-purple-300 to-rose-200",
    "from-pink-300 to-indigo-300",
    "from-amber-200 to-rose-300",
  ];
  const hash = [...seed].reduce((total, char) => total + char.charCodeAt(0), 0);
  return palettes[hash % palettes.length];
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function percentage(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}

export function sortByDateDesc<T>(items: T[], pick: (item: T) => Date | string | null | undefined): T[] {
  return [...items].sort((a, b) => {
    const left = pick(a) ? new Date(pick(a) as string).getTime() : 0;
    const right = pick(b) ? new Date(pick(b) as string).getTime() : 0;
    return right - left;
  });
}

export function groupBy<T>(items: T[], key: (item: T) => string): Record<string, T[]> {
  return items.reduce<Record<string, T[]>>((accumulator, item) => {
    const group = key(item);
    accumulator[group] = accumulator[group] ?? [];
    accumulator[group].push(item);
    return accumulator;
  }, {});
}
