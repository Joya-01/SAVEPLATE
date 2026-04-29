'use server';

import { z } from 'genkit';
import { ai } from '@/ai/genkit';

const GenerateRecipesInputSchema = z.object({
  ingredients: z.array(z.string().min(1)).min(1),
});

const RecipeSchema = z.object({
  recipeName: z.string(),
  instructions: z.array(z.string()).min(1),
  difficulty: z.string(),
});

const GenerateRecipesOutputSchema = z.object({
  recipes: z.array(RecipeSchema).length(3),
});

export type GenerateRecipesInput = z.infer<typeof GenerateRecipesInputSchema>;
export type RecipeSuggestion = z.infer<typeof RecipeSchema>;
export type GenerateRecipesOutput = z.infer<typeof GenerateRecipesOutputSchema>;

export async function generateRecipes(input: GenerateRecipesInput): Promise<GenerateRecipesOutput> {
  return generateRecipesFlow(input);
}

const generateRecipesPrompt = ai.definePrompt({
  name: 'generateRecipesPrompt',
  input: { schema: GenerateRecipesInputSchema },
  output: { schema: GenerateRecipesOutputSchema },
  prompt: `You are an expert home chef AI.

Generate exactly 3 recipe suggestions using ONLY the provided ingredients.
Do not add ingredients that are not listed. Water, salt, and oil are allowed.

Ingredients:
{{#each ingredients}}
- {{{this}}}
{{/each}}

Return strict JSON in this shape:
{
  "recipes": [
    {
      "recipeName": "string",
      "instructions": ["step 1", "step 2"],
      "difficulty": "Easy | Medium | Hard"
    }
  ]
}
`,
});

const generateRecipesFlow = ai.defineFlow(
  {
    name: 'generateRecipesFlow',
    inputSchema: GenerateRecipesInputSchema,
    outputSchema: GenerateRecipesOutputSchema,
  },
  async (input) => {
    const { output } = await generateRecipesPrompt(input);
    return output!;
  }
);

