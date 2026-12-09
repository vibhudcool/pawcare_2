import { PawPrint } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  size = "default",
}: {
  className?: string;
  size?: "default" | "lg";
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex items-center justify-center rounded-sm bg-burgundy text-burgundy-foreground",
          size === "lg" ? "h-10 w-10" : "h-8 w-8"
        )}
      >
        <PawPrint className={size === "lg" ? "h-5 w-5" : "h-4 w-4"} />
      </span>
      <span
        className={cn(
          "font-display uppercase leading-none tracking-[0.02em] text-burgundy",
          size === "lg" ? "text-3xl" : "text-xl"
        )}
      >
        PawCare
      </span>
    </span>
  );
}
