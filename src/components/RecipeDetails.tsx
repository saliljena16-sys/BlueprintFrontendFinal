import { useState, useEffect } from "react";
import { useParams } from "react-router";
import type { Meal, Recipe, RecipeIngredient } from "../types";
import "./RecipeDetails.css";

interface Props {
  fridge: string[];
  favorites: Meal[];
  onFavorite: (meal: Meal) => void;
  onBack: () => void;
}

function RecipeDetails({
  fridge,
  favorites,
  onFavorite,
  onBack
}: Props) {
  const { mealId = "" } = useParams();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchRecipe() {
      try {
        if (!/^\d+$/.test(mealId)) {
          setError("Recipe not found.");
          return;
        }

        const response = await fetch(
          "https://www.themealdb.com/api/json/v1/1/lookup.php?i=" +
            encodeURIComponent(mealId),
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to load recipe");
        }

        const data = await response.json();

        if (data.meals && data.meals.length > 0) {
          setRecipe(data.meals[0]);
        } else {
          setError("Recipe not found.");
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Could not load recipe details.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchRecipe();
    return () => controller.abort();
  }, [mealId]);

  if (loading) {
    return <p>Loading recipe details...</p>;
  }

  if (error || recipe === null) {
    return (
      <div>
        <button onClick={onBack}>Back to Recipes</button>
        <p className="error">{error}</p>
      </div>
    );
  }

  const requiredIngredients: RecipeIngredient[] = [];

  for (let i = 1; i <= 20; i++) {
    const name = recipe[`strIngredient${i}`];
    const measure = recipe[`strMeasure${i}`];

    if (name && name.trim() !== "") {
      let amount = "";

      if (measure) {
        amount = measure.trim();
      }

      requiredIngredients.push({
        name: name.trim(),
        measure: amount
      });
    }
  }

  function hasIngredient(name: string) {
    for (const item of fridge) {
      if (item.toLowerCase() === name.toLowerCase()) {
        return true;
      }
    }

    return false;
  }

  const available: RecipeIngredient[] = [];
  const missing: RecipeIngredient[] = [];

  for (const ingredient of requiredIngredients) {
    if (hasIngredient(ingredient.name)) {
      available.push(ingredient);
    } else {
      missing.push(ingredient);
    }
  }

  let matchPercentage = 0;

  if (requiredIngredients.length > 0) {
    matchPercentage = Math.round(
      (available.length / requiredIngredients.length) * 100
    );
  }

  const steps: string[] = [];
  const instructions = recipe.strInstructions.split("\n");

  for (const instruction of instructions) {
    if (instruction.trim() !== "") {
      steps.push(instruction.trim());
    }
  }

  let favoriteText = "♡ Save Recipe";

  for (const favorite of favorites) {
    if (favorite.idMeal === recipe.idMeal) {
      favoriteText = "♥ Saved";
    }
  }

  return (
    <section className="recipe-details">
      <div className="details-navigation">
        <button onClick={onBack}>
          Back to Recipes
        </button>

        <button onClick={() => onFavorite({
          idMeal: recipe.idMeal,
          strMeal: recipe.strMeal,
          strMealThumb: recipe.strMealThumb
        })}>
          {favoriteText}
        </button>
      </div>

      <img
        className="recipe-banner"
        src={recipe.strMealThumb}
        alt={recipe.strMeal}
      />

      <h1>{recipe.strMeal}</h1>

      <p>
        {recipe.strArea} Cuisine | {recipe.strCategory}
      </p>

      <div className="match-section">
        <h2>{matchPercentage}% Ingredient Match</h2>

        <p>
          You have {available.length} of{" "}
          {requiredIngredients.length} ingredients.
        </p>

        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: matchPercentage + "%" }}
          />
        </div>
      </div>

      <div className="ingredient-comparison">
        <div className="available-ingredients">
          <h2>Ingredients You Have</h2>

          {available.length === 0 && (
            <p>No matching ingredients.</p>
          )}

          {available.map((ingredient, index) => (
            <p key={index}>
              ✓ {ingredient.measure} {ingredient.name}
            </p>
          ))}
        </div>

        <div className="missing-ingredients">
          <h2>Missing Ingredients</h2>

          {missing.length === 0 && (
            <p>You have everything you need!</p>
          )}

          {missing.map((ingredient, index) => (
            <p key={index}>
              ✗ {ingredient.measure} {ingredient.name}
            </p>
          ))}
        </div>
      </div>

      <div className="cooking-instructions">
        <h2>Cooking Instructions</h2>

        {steps.map((step, index) => (
          <div className="cooking-step" key={index}>
            <span className="step-number">
              {index + 1}
            </span>

            <p>{step}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default RecipeDetails;
