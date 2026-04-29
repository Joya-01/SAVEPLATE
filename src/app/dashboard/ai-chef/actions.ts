"use server";

import { generateRecipes } from "@/ai/flows/generate-recipes";

export type RecipeResult = {
  recipeName: string;
  instructions: string[];
  difficulty: string;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientAiError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: number; status?: string; originalMessage?: string; message?: string };
  const msg = `${err.originalMessage ?? ""} ${err.message ?? ""}`.toLowerCase();
  return err.code === 503 || err.status === "UNAVAILABLE" || msg.includes("503") || msg.includes("unavailable");
}

async function generateWithRetry(ingredients: string[]): Promise<RecipeResult[]> {
  const backoffsMs = [500, 1200];
  let lastError: unknown;

  for (let attempt = 0; attempt <= backoffsMs.length; attempt++) {
    try {
      const { recipes } = await generateRecipes({ ingredients });
      return recipes;
    } catch (error) {
      lastError = error;
      if (!isTransientAiError(error) || attempt === backoffsMs.length) break;
      await sleep(backoffsMs[attempt]);
    }
  }

  throw lastError;
}

function fallbackRecipes(ingredients: string[]): RecipeResult[] {
  const top = ingredients.slice(0, 4);
  const ingredientText = top.join(", ");

  return [
    {
      recipeName: "Quick Skillet Mix",
      instructions: [
        `Prepare these ingredients: ${ingredientText}.`,
        "Heat a pan with a little oil, then add firmer ingredients first.",
        "Cook until tender, add softer ingredients, and season with salt.",
        "Serve warm as a simple one-pan meal.",
      ],
      difficulty: "Easy",
    },
    {
      recipeName: "Hearty Soup Bowl",
      instructions: [
        `Chop and combine: ${ingredientText}.`,
        "Boil water, add ingredients in stages based on cooking time.",
        "Simmer until all ingredients are soft and flavors combine.",
        "Adjust seasoning and serve hot.",
      ],
      difficulty: "Medium",
    },
    {
      recipeName: "Oven Roast Plate",
      instructions: [
        `Cut and spread ${ingredientText} on a tray.`,
        "Drizzle a small amount of oil and add salt.",
        "Roast until edges are browned and centers are cooked.",
        "Serve as a roasted platter or side dish.",
      ],
      difficulty: "Easy",
    },
  ];
}

export async function generateRecipeSuggestionsAction(ingredients: string[]): Promise<RecipeResult[]> {
  const cleanedIngredients = ingredients
    .map((item) => item.trim())
    .filter(Boolean);

  if (cleanedIngredients.length === 0) return [];

  try {
    return await generateWithRetry(cleanedIngredients);
  } catch (error) {
    if (!isTransientAiError(error)) throw error;
    console.warn("AI Smart Chef unavailable, using fallback recipes.");
    return fallbackRecipes(cleanedIngredients);
  }
}

