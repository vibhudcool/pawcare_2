import Link from "next/link";
import { Check, Clock } from "lucide-react";
import { listServices, toServiceDTO } from "@/lib/services";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata = { title: "Services" };

export default async function ServicesPage() {
  const services = (await listServices()).map(toServiceDTO);
  const bookable = services.filter((service) => service.kind !== "boarding");
  const boarding = services.find((service) => service.kind === "boarding");

  return (
    <div className="space-y-7">
      <PageHeader
        title="Services & pricing"
        description="Pick a service, grab a live slot and we'll handle the rest."
      />

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {bookable.map((service) => (
          <Card
            key={service.slug}
            className="flex flex-col overflow-hidden transition-shadow hover:shadow-lift"
          >
            <div className="relative h-44">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={service.image || "/images/mascot.jpg"}
                alt={service.name}
                className="h-full w-full object-cover"
              />
              {service.popular && (
                <div className="absolute left-3 top-3">
                  <Badge className="border-transparent bg-burgundy text-burgundy-foreground">
                    Most popular
                  </Badge>
                </div>
              )}
            </div>
            <CardHeader>
              <CardTitle>{service.name}</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 space-y-4">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {service.description}
              </p>
              {service.services.length > 0 && (
                <ul className="space-y-2">
                  {service.services.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-sm text-foreground"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t border-border pt-4">
              <div>
                <p className="font-display text-2xl font-semibold text-foreground">
                  ₹{service.price}
                </p>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  {service.duration}
                </p>
              </div>
              <Button asChild>
                <Link
                  href={`/dashboard/appointments/new?package=${service.slug}`}
                >
                  Book Appointment
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {boarding && (
        <Card className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-foreground">
              {boarding.name} — ₹{boarding.price}
            </h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {boarding.description}
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href={`/dashboard/appointments/new?package=${boarding.slug}`}>
              Book boarding
            </Link>
          </Button>
        </Card>
      )}
    </div>
  );
}
