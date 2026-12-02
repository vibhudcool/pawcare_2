import type { LucideIcon } from "lucide-react";
import {
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function AuthCardHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: React.ReactNode;
}) {
  return (
    <CardHeader className="items-center space-y-2 text-center">
      <span className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-soft">
        <Icon className="h-6 w-6" />
      </span>
      <CardTitle className="text-2xl">{title}</CardTitle>
      <CardDescription className="max-w-xs">{description}</CardDescription>
    </CardHeader>
  );
}
