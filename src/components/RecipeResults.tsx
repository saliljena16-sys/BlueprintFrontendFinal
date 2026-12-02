import { useEffect, useRef, useState } from "react";
import type { Meal } from "../types";
import { fetchRecipe, getMatchPercentage, getRecipeIngredients, isInFridge } from "../recipeIngredients";

interface Props {
  recipes: Meal[];
  fridge: string[];
  onOpen: (meal: Meal) => void;
  onFavorite: (meal: Meal) => void;
  getFavoriteText: (meal: Meal) => string;
}

interface RecipeMatch {
  category: string;
  percentage: number;
}

export default function RecipeResults({
  recipes, fridge, onOpen, onFavorite, getFavoriteText
}: Props) {
  const [matches, setMatches] = useState<Map<string, RecipeMatch> | null>(null);
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("default");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => request.current?.abort();
  }, []);

  async function loadFilters() {
    const controller = new AbortController();
    request.current = controller;
    const nextMatches = new Map<string, RecipeMatch>();
    setLoading(true);
    setError("");

    try {
      // TheMealDB looks up one recipe at a time. Limit concurrent requests.
      for (let i = 0; i < recipes.length; i += 6) {
        const batch = recipes.slice(i, i + 6);
        await Promise.all(batch.map(async (meal) => {
          const recipe = await fetchRecipe(meal.idMeal, controller.signal);
          if (!recipe) return;

          const ingredients = getRecipeIngredients(recipe);
          const available = ingredients.filter(({ name }) => isInFridge(fridge, name));
          nextMatches.set(meal.idMeal, {
            category: recipe.strCategory?.trim() || "Uncategorized",
            percentage: getMatchPercentage(available.length, ingredients.length)
          });
        }));
      }

      setMatches(nextMatches);
    } catch {
      if (!controller.signal.aborted) {
        setError("Could not load sorting and filters. Try again.");
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
      controller.abort();
    }
  }

  const categories = [...new Set(Array.from(matches?.values() ?? [], (match) => match.category))]
    .sort((a, b) => a.localeCompare(b));
  const visible = recipes.filter((meal) => !category || matches?.get(meal.idMeal)?.category === category);

  if (sort === "match") {
    visible.sort((a, b) =>
      (matches?.get(b.idMeal)?.percentage ?? -1) - (matches?.get(a.idMeal)?.percentage ?? -1)
    );
  }

  return (
    <>
      {matches ? (
        <div className="recipe-filters">
          <label>
            Category
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {categories.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>
            Sort by
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="default">Recommended order</option>
              <option value="match">Highest ingredient match</option>
            </select>
          </label>
        </div>
      ) : (
        <button onClick={loadFilters} disabled={loading}>
          {loading ? "Loading recipe categories and matches…" : "Show sorting and filters"}
        </button>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      <p aria-live="polite">{visible.length} recipes found</p>
      <div className="recipe-grid">
        {visible.map((meal) => {
          const match = matches?.get(meal.idMeal);

          return (
            <article className="recipe-card" key={meal.idMeal}>
              <img src={meal.strMealThumb} alt={meal.strMeal} loading="lazy" />
              <h3>{meal.strMeal}</h3>
              {match && <p className="recipe-match">{match.category} · {match.percentage}% match</p>}
              <div className="recipe-buttons">
                <button onClick={() => onOpen(meal)}>View Recipe</button>
                <button onClick={() => onFavorite(meal)}>{getFavoriteText(meal)}</button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
