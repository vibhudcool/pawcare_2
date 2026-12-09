import { cn } from "@/lib/utils";

/**
 * Organic scalloped wave used as a section separator.
 * Drop it at the bottom of a coloured band and give the path a fill class.
 */
export function Wave({
  className,
  pathClassName,
  flip = false,
}: {
  className?: string;
  pathClassName?: string;
  flip?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 1440 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("block h-16 w-full sm:h-24", flip && "rotate-180", className)}
    >
      <path
        d="M0 70 q60 -60 120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 L1440 100 L0 100 Z"
        className={pathClassName ?? "fill-secondary"}
      />
    </svg>
  );
}

/** Thin hand-drawn squiggle, used under headings. */
export function Squiggle({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 14"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="none"
      className={cn("h-3 w-44", className)}
    >
      <path
        d="M3 10.5C30 4.5 55 3.5 82 6.5C109 9.5 132 11 158 7.5C181 4.5 200 4 217 6.5"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
