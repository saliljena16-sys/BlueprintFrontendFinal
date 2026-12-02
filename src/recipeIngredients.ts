import type { Recipe, RecipeIngredient } from './types';

export async function fetchRecipe(id: string, signal: AbortSignal): Promise<Recipe | null> {
  const response = await fetch(
    'https://www.themealdb.com/api/json/v1/1/lookup.php?i=' + encodeURIComponent(id),
    { signal }
  );

  if (!response.ok) {
    throw new Error('Could not load recipe details.');
  }

  const data: { meals: Recipe[] | null } = await response.json();
  return data.meals?.[0] ?? null;
}

export function getRecipeIngredients(recipe: Recipe): RecipeIngredient[] {
  const ingredients: RecipeIngredient[] = [];

  for (let i = 1; i <= 20; i++) {
    const name = recipe[`strIngredient${i}`]?.trim();
    if (name) {
      ingredients.push({ name, measure: recipe[`strMeasure${i}`]?.trim() ?? '' });
    }
  }

  return ingredients;
}

export function isInFridge(fridge: string[], ingredient: string) {
  return fridge.some((item) => item.toLowerCase() === ingredient.toLowerCase());
}

export function getMatchPercentage(available: number, total: number) {
  return total === 0 ? 0 : Math.round((available / total) * 100);
}
