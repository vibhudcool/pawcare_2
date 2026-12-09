export interface NutritionInput {
  type: "Dog" | "Cat" | "Other";
  /** Free text age, e.g. "2 years", "6 months". */
  age: string;
  breed: string;
  /** Weight as text, e.g. "12 kg". */
  weight: string;
}

export interface NutritionAdvice {
  dailyCalories: string;
  mealsPerDay: string;
  portion: string;
  protein: string;
  foods: string[];
  avoid: string[];
  tips: string[];
}

function numericWeight(weight: string): number | null {
  const match = /([\d.]+)/.exec(weight.replace(",", "."));
  return match ? Number(match[1]) : null;
}

function ageInMonths(age: string): number | null {
  const years = /([\d.]+)\s*(?:year|yr|y)/i.exec(age);
  if (years) return Number(years[1]) * 12;
  const months = /([\d.]+)\s*(?:month|mo|m)\b/i.exec(age);
  if (months) return Number(months[1]);
  const weeks = /([\d.]+)\s*(?:week|wk|w)/i.exec(age);
  if (weeks) return Number(weeks[1]) / 4.3;
  return null;
}

/**
 * General feeding guidance based on species, age and body weight.
 *
 * This is educational information, not a diagnosis or a prescription. The
 * labels say so wherever it is shown.
 */
export function nutritionAdvice(input: NutritionInput): NutritionAdvice {
  const months = ageInMonths(input.age);
  const kg = numericWeight(input.weight);
  const isPuppy = months !== null && months < 12;
  const isSenior = months !== null && months >= 84;
  const isCat = input.type === "Cat";

  // Rough maintenance energy requirement (RER ≈ 70 × kg^0.75).
  const rer = kg ? Math.round(70 * Math.pow(kg, 0.75)) : null;
  const factor = isPuppy ? 2 : isSenior ? 1.2 : 1.6;
  const dailyCalories = rer ? `${Math.round(rer * factor)} kcal` : "Ask your vet";

  const mealsPerDay = isPuppy
    ? "3–4 small meals"
    : isCat
      ? "2–4 small meals (cats prefer grazing)"
      : "2 meals";

  const portion = kg
    ? `${Math.round(kg * (isPuppy ? 28 : 20))}–${Math.round(
        kg * (isPuppy ? 34 : 25)
      )} g of complete food per day, split across meals`
    : "Follow the feeding chart on a complete pet food packet and adjust to body condition";

  const protein = isCat
    ? "High animal protein — cats are obligate carnivores and need taurine."
    : "A named animal protein (chicken, fish, lamb) as the first ingredient.";

  const foods =
    input.type === "Other"
      ? ["A species-appropriate complete pellet", "Fresh water at all times"]
      : isCat
        ? [
            "Complete wet or dry cat food",
            "Cooked plain chicken or fish (no bones)",
            "Fresh water — cats often need encouragement to drink",
          ]
        : [
            "Complete dry or wet dog food",
            "Cooked lean meat, pumpkin or rice in small amounts",
            "Carrots, green beans or apple as low-calorie treats",
          ];

  const avoid =
    input.type === "Other"
      ? ["Processed human snacks", "Anything not confirmed safe for the species"]
      : isCat
        ? ["Onions, garlic and chives", "Grapes and raisins", "Cow's milk", "Raw dough", "Chocolate"]
        : [
            "Chocolate, grapes and raisins",
            "Onions, garlic and chives",
            "Cooked bones and xylitol (sweetener)",
            "Grapes, macadamia nuts and alcohol",
          ];

  const tips = [
    "Measure portions with a cup rather than free-feeding.",
    "Weigh your pet monthly and adjust food to keep a healthy body condition.",
    "Introduce any new food gradually over 5–7 days.",
    "Fresh water should always be available.",
    "Treats should stay under about 10% of daily calories.",
  ];
  if (isSenior) {
    tips.push("Senior pets often benefit from joint support and fewer calories — ask your vet.");
  }
  if (isPuppy) {
    tips.push("Puppies and kittens need a growth-formula food until they are about a year old.");
  }

  return {
    dailyCalories,
    mealsPerDay,
    portion,
    protein,
    foods,
    avoid,
    tips,
  };
}
