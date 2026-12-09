import { PawPrint, Sparkle } from "lucide-react";
import { cn } from "@/lib/utils";

/** Small scattered paw prints used as retro decorative accents. */
export function PawDoodle({
  className,
  count = 3,
}: {
  className?: string;
  count?: number;
}) {
  const rotations = [-24, 12, -8, 20];
  return (
    <span className={cn("inline-flex items-end gap-2", className)} aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <PawPrint
          key={i}
          style={{ transform: `rotate(${rotations[i % rotations.length]}deg)` }}
          className="h-4 w-4 text-burgundy/30"
        />
      ))}
    </span>
  );
}

/** Four-point sparkle accent. */
export function SparkleDoodle({ className }: { className?: string }) {
  return (
    <Sparkle className={cn("h-4 w-4 text-burgundy/40", className)} aria-hidden="true" />
  );
}
