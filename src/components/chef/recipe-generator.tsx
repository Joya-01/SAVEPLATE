"use client";

import { useMemo, useState, useTransition } from "react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useMyDonations } from "@/hooks/use-donations";
import { generateRecipeSuggestionsAction, type RecipeResult } from "@/app/dashboard/ai-chef/actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { ChefHat, Sparkles } from "lucide-react";

export function RecipeGenerator() {
  const { user, loading: userLoading } = useCurrentUser();
  const { donations, loading: donationsLoading } = useMyDonations(user?.id);
  const [recipes, setRecipes] = useState<RecipeResult[]>([]);
  const [ingredientInput, setIngredientInput] = useState("");
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const edibleIngredients = useMemo(() => {
    const values = donations
      .filter((donation) => donation.category === "Edible" && donation.status !== "completed")
      .map((donation) => donation.foodType?.trim())
      .filter((name): name is string => Boolean(name));

    return Array.from(new Set(values));
  }, [donations]);

  const finalIngredients = useMemo(() => {
    const merged = [...selectedIngredients, ...edibleIngredients];
    return Array.from(new Set(merged.map((item) => item.trim()).filter(Boolean)));
  }, [selectedIngredients, edibleIngredients]);

  const addIngredient = () => {
    const normalized = ingredientInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (normalized.length === 0) return;

    setSelectedIngredients((prev) => Array.from(new Set([...prev, ...normalized])));
    setIngredientInput("");
  };

  const removeIngredient = (name: string) => {
    setSelectedIngredients((prev) => prev.filter((item) => item !== name));
  };

  const handleGenerate = () => {
    setError(null);
    startTransition(async () => {
      try {
        const result = await generateRecipeSuggestionsAction(finalIngredients);
        setRecipes(result);
      } catch {
        setError("Could not generate recipes right now. Please try again.");
      }
    });
  };

  if (userLoading || donationsLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-36 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ChefHat className="h-5 w-5" />
            AI Smart Chef
          </CardTitle>
          <CardDescription>
            Generate 3 recipes from your current Edible inventory.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={ingredientInput}
              onChange={(e) => setIngredientInput(e.target.value)}
              placeholder="Type ingredients (e.g. rice, tomato, onion)"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addIngredient();
                }
              }}
            />
            <Button type="button" variant="outline" onClick={addIngredient} className="w-full sm:w-auto">
              Add Ingredient
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {finalIngredients.length > 0 ? (
              finalIngredients.map((item) => (
                <Badge key={item} variant="outline">
                  <span className="mr-2">{item}</span>
                  {selectedIngredients.includes(item) ? (
                    <button
                      type="button"
                      aria-label={`Remove ${item}`}
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => removeIngredient(item)}
                    >
                      x
                    </button>
                  ) : null}
                </Badge>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                Add ingredients above, or keep using your Edible inventory suggestions.
              </p>
            )}
          </div>
          <Button
            onClick={handleGenerate}
            disabled={finalIngredients.length === 0 || isPending}
            className="w-full sm:w-auto"
          >
            <Sparkles className="mr-2 h-4 w-4" />
            {isPending ? "Generating..." : "Generate Recipes"}
          </Button>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </CardContent>
      </Card>

      {recipes.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {recipes.map((recipe) => (
            <Card key={recipe.recipeName}>
              <CardHeader>
                <CardTitle className="text-lg">{recipe.recipeName}</CardTitle>
                <CardDescription>Difficulty: {recipe.difficulty}</CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                  {recipe.instructions.map((step, idx) => (
                    <li key={`${recipe.recipeName}-step-${idx}`}>{step}</li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}

