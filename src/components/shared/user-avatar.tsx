import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, initials } from "@/lib/utils";

export function UserAvatar({
  name,
  src,
  size = "md",
  className,
  ring = false,
}: {
  name?: string | null;
  src?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  ring?: boolean;
}) {
  const sizes = {
    xs: "size-7 text-[10px]",
    sm: "size-9 text-xs",
    md: "size-11 text-sm",
    lg: "size-16 text-base",
    xl: "size-24 text-xl",
  } as const;

  return (
    <Avatar className={cn(sizes[size], ring && "ring-2 ring-white/70 dark:ring-white/10", className)}>
      {src ? <AvatarImage src={src} alt={name ?? "Profile photo"} /> : null}
      <AvatarFallback className={sizes[size]}>{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

export function CoupleAvatars({
  us,
  them,
  size = "md",
}: {
  us: { name?: string | null; src?: string | null };
  them?: { name?: string | null; src?: string | null } | null;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  return (
    <div className="flex items-center -space-x-3">
      <UserAvatar name={us.name} src={us.src} size={size} ring className="relative z-10" />
      {them && <UserAvatar name={them.name} src={them.src} size={size} ring className="relative" />}
    </div>
  );
}
