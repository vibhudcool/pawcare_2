import type { AchievementCategory, AffectionType, MemoryCategory, Mood, Rarity } from "@/types";

export const APP_NAME = "Between Us";
export const TAGLINE = "Two hearts. One story. Endless memories.";

export const ROMANTIC_LINES = [
  "Every day with you is another beautiful page in our story.",
  "Two hearts, one beautiful journey.",
  "Make today another memory worth keeping.",
  "Some stories are written in ink. Ours is written in moments.",
  "Home is wherever your name appears on my screen.",
  "The best chapters are the ones we wrote together.",
];

export function romanticLine(seed: number): string {
  return ROMANTIC_LINES[Math.abs(seed) % ROMANTIC_LINES.length];
}

export const MOOD_OPTIONS: Array<{ value: Mood; label: string; emoji: string; tone: string }> = [
  { value: "happy", label: "Happy", emoji: "😊", tone: "bg-amber-100 text-amber-900" },
  { value: "excited", label: "Excited", emoji: "🤩", tone: "bg-orange-100 text-orange-900" },
  { value: "loved", label: "Loved", emoji: "🥰", tone: "bg-rose-100 text-rose-900" },
  { value: "calm", label: "Calm", emoji: "🌿", tone: "bg-emerald-100 text-emerald-900" },
  { value: "sad", label: "Sad", emoji: "🌧️", tone: "bg-sky-100 text-sky-900" },
  { value: "stressed", label: "Stressed", emoji: "😮‍💨", tone: "bg-violet-100 text-violet-900" },
  { value: "angry", label: "Angry", emoji: "🔥", tone: "bg-red-100 text-red-900" },
  { value: "tired", label: "Tired", emoji: "😴", tone: "bg-slate-100 text-slate-900" },
  { value: "missing-you", label: "Missing you", emoji: "💭", tone: "bg-fuchsia-100 text-fuchsia-900" },
];

export function moodMeta(mood?: Mood | null) {
  return MOOD_OPTIONS.find((option) => option.value === mood) ?? null;
}

export const MEMORY_CATEGORY_LABELS: Record<MemoryCategory, { label: string; emoji: string }> = {
  "first-meeting": { label: "First meeting", emoji: "✨" },
  "first-date": { label: "First date", emoji: "🌹" },
  travel: { label: "Travel", emoji: "🧳" },
  birthday: { label: "Birthday", emoji: "🎂" },
  anniversary: { label: "Anniversary", emoji: "💞" },
  surprise: { label: "Surprise", emoji: "🎁" },
  "special-moment": { label: "Special moment", emoji: "🌟" },
  everyday: { label: "Everyday", emoji: "☕" },
};

export const BUCKET_CATEGORY_LABELS: Record<string, { label: string; emoji: string }> = {
  travel: { label: "Travel", emoji: "✈️" },
  restaurants: { label: "Restaurants", emoji: "🍜" },
  adventures: { label: "Adventures", emoji: "🪂" },
  movies: { label: "Movies", emoji: "🎬" },
  "future-goals": { label: "Future goals", emoji: "🌱" },
  experiences: { label: "Experiences", emoji: "🎡" },
  "personal-dreams": { label: "Personal dreams", emoji: "💫" },
};

export const AFFECTION_OPTIONS: Array<{ value: AffectionType; label: string; emoji: string }> = [
  { value: "hug", label: "Virtual hug", emoji: "🤗" },
  { value: "kiss", label: "A kiss", emoji: "💋" },
  { value: "love", label: "Sending love", emoji: "💝" },
  { value: "thinking", label: "Thinking of you", emoji: "💭" },
  { value: "missing", label: "Missing you", emoji: "🥺" },
  { value: "good-morning", label: "Good morning", emoji: "🌅" },
  { value: "good-night", label: "Good night", emoji: "🌙" },
];

export const OPEN_WHEN_LABELS: Record<string, { label: string; emoji: string }> = {
  "miss-me": { label: "Open when you miss me", emoji: "🥺" },
  "feel-sad": { label: "Open when you feel sad", emoji: "🌧️" },
  "cannot-sleep": { label: "Open when you cannot sleep", emoji: "🌙" },
  "feel-stressed": { label: "Open when you feel stressed", emoji: "🍃" },
  "need-motivation": { label: "Open when you need motivation", emoji: "🔥" },
  "after-argument": { label: "Open when we have an argument", emoji: "🕊️" },
  "need-a-smile": { label: "Open when you need a smile", emoji: "😊" },
  "proud-of-you": { label: "Open when you need to feel proud", emoji: "🏅" },
  custom: { label: "A custom moment", emoji: "💌" },
};

export const LETTER_TEMPLATES: Array<{ id: string; name: string; title: string; body: string }> = [
  {
    id: "blank",
    name: "Blank page",
    title: "",
    body: "",
  },
  {
    id: "birthday",
    name: "Birthday letter",
    title: "Happy birthday, my favourite person",
    body: "There is a particular kind of joy in watching you grow older and knowing I get to keep you.\n\nToday is about you — your laugh, your terrible jokes, the way you make ordinary rooms feel warm.\n\nI hope this year is gentle with you.",
  },
  {
    id: "anniversary",
    name: "Anniversary letter",
    title: "Another year of us",
    body: "Another year of us: the small fights and the softer apologies, the plans we made and the ones we abandoned.\n\nThank you for staying. Thank you for choosing this, again and again.",
  },
  {
    id: "future",
    name: "Open in the future",
    title: "For you, one year from now",
    body: "By the time you read this, we will have changed a little. I hope we are kinder to each other than we were today.\n\nWhatever happened, remember this: I was sure about you.",
  },
];

export const RARITY_STYLES: Record<Rarity, { label: string; ring: string; chip: string; glow: string }> = {
  common: {
    label: "Common",
    ring: "ring-stone-300",
    chip: "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200",
    glow: "shadow-none",
  },
  rare: {
    label: "Rare",
    ring: "ring-sky-300",
    chip: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200",
    glow: "shadow-[0_0_24px_-8px] shadow-sky-300",
  },
  epic: {
    label: "Epic",
    ring: "ring-violet-300",
    chip: "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200",
    glow: "shadow-[0_0_28px_-6px] shadow-violet-300",
  },
  legendary: {
    label: "Legendary",
    ring: "ring-amber-300",
    chip: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
    glow: "shadow-[0_0_32px_-4px] shadow-amber-300",
  },
};

export const ACHIEVEMENT_CATEGORY_LABELS: Record<AchievementCategory, string> = {
  streak: "Diary streaks",
  diary: "Writing milestones",
  relationship: "Relationship",
  memory: "Memories",
  letters: "Love letters",
  questions: "Daily questions",
  "bucket-list": "Bucket list",
  consistency: "Consistency",
};

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", icon: "Home" },
  { href: "/diary", label: "My diary", icon: "BookHeart" },
  { href: "/partner-diary", label: "Partner", icon: "HeartHandshake" },
  { href: "/memories", label: "Memories", icon: "Images" },
  { href: "/streaks", label: "Streaks", icon: "Flame" },
  { href: "/achievements", label: "Achievements", icon: "Trophy" },
  { href: "/letters", label: "Letters", icon: "MailOpen" },
  { href: "/open-when", label: "Open when", icon: "HeartHandshake" },
  { href: "/mood", label: "Mood", icon: "Smile" },
  { href: "/daily-question", label: "Daily question", icon: "MessageCircleHeart" },
  { href: "/bucket-list", label: "Bucket list", icon: "ListChecks" },
  { href: "/calendar", label: "Calendar", icon: "CalendarHeart" },
  { href: "/voice-memories", label: "Voice", icon: "Mic" },
  { href: "/on-this-day", label: "On this day", icon: "Sparkles" },
  { href: "/rewind", label: "Rewind", icon: "Film" },
] as const;

export const PRIMARY_NAV = NAV_ITEMS.slice(0, 7);

/** A short, curated timezone list for pickers (full ICU list in lib/dates). */
export const TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Asia/Karachi",
  "Asia/Dhaka",
  "Asia/Kathmandu",
  "Asia/Colombo",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Africa/Nairobi",
  "Australia/Sydney",
  "Australia/Melbourne",
  "Pacific/Auckland",
  "UTC",
] as const;
