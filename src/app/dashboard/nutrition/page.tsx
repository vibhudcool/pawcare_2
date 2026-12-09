import { redirect } from "next/navigation";
import { Bone, Info, Utensils } from "lucide-react";
import { Pet } from "@/models/pet.model";
import { requireUser } from "@/lib/session";
import { nutritionAdvice } from "@/lib/nutrition";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { PawPrint } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export const metadata = { title: "Nutrition Guide" };

export default async function NutritionPage({
  searchParams,
}: {
  searchParams: Promise<{ pet?: string }>;
}) {
  const user = await requireUser();
  if (!user) redirect("/login");
  const { pet: selected } = await searchParams;

  const pets = await Pet.find({ ownerId: user.id }).sort({ name: 1 });
  if (pets.length === 0) {
    return (
      <EmptyState
        icon={PawPrint}
        title="Add a pet first"
        description="The nutrition guide uses your pet's details to give relevant feeding guidance."
        action={
          <Button asChild>
            <Link href="/dashboard/pets">Go to My Pets</Link>
          </Button>
        }
      />
    );
  }

  const active = pets.find((pet) => String(pet._id) === selected) ?? pets[0];
  const advice = nutritionAdvice({
    type: active.type,
    age: active.age,
    breed: active.breed,
    weight: active.weight,
  });

  return (
    <div className="space-y-7">
      <PageHeader
        title="Nutrition guide"
        description="General feeding guidance built from your pet's species, age and weight — not a diagnosis."
      />

      <div className="flex flex-wrap gap-2">
        {pets.map((pet) => (
          <Link
            key={String(pet._id)}
            href={`/dashboard/nutrition?pet=${String(pet._id)}`}
            className={
              String(pet._id) === String(active._id)
                ? "border-burgundy bg-secondary/60 px-3 py-1.5 text-xs font-bold text-burgundy"
                : "border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted"
            }
          >
            {pet.name}
          </Link>
        ))}
      </div>

      <p className="flex items-start gap-2 rounded-lg border border-burgundy/25 bg-secondary/40 px-4 py-3 text-sm text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" />
        This is general educational guidance, not a veterinary diagnosis or a
        prescription. For a feeding plan tailored to your pet — especially with
        a medical condition — please consult a veterinarian.
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Estimated daily energy
          </p>
          <p className="font-display text-2xl text-burgundy">
            {advice.dailyCalories}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Meals per day
          </p>
          <p className="font-display text-2xl text-burgundy">{advice.mealsPerDay}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Guide portion
          </p>
          <p className="text-sm font-bold text-foreground">{advice.portion}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Protein
          </p>
          <p className="text-sm font-bold text-foreground">{advice.protein}</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Utensils className="h-4 w-4 text-burgundy" />
              Good choices
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {advice.foods.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm">
                  <Badge variant="success" className="mt-0.5 shrink-0">
                    Yes
                  </Badge>
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bone className="h-4 w-4 text-burgundy" />
              Best avoided
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {advice.avoid.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm">
                  <Badge variant="destructive" className="mt-0.5 shrink-0">
                    No
                  </Badge>
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Everyday feeding tips</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2 sm:grid-cols-2">
            {advice.tips.map((tip) => (
              <li
                key={tip}
                className="rounded-lg bg-secondary/60 px-4 py-3 text-sm text-foreground"
              >
                {tip}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
