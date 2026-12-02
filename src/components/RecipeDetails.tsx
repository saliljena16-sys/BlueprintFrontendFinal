import { useState, useEffect } from "react";
import { useParams } from "react-router";
import type { Meal, Recipe, RecipeIngredient } from "../types";
import { fetchRecipe, getMatchPercentage, getRecipeIngredients, isInFridge } from "../recipeIngredients";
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

    async function loadRecipe() {
      try {
        if (!/^\d+$/.test(mealId)) {
          setError("Recipe not found.");
          return;
        }

        const result = await fetchRecipe(mealId, controller.signal);
        if (!controller.signal.aborted) {
          setRecipe(result);
          if (result === null) {
            setError("Recipe not found.");
          }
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

    loadRecipe();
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

  const requiredIngredients = getRecipeIngredients(recipe);

  const available: RecipeIngredient[] = [];
  const missing: RecipeIngredient[] = [];

  for (const ingredient of requiredIngredients) {
    if (isInFridge(fridge, ingredient.name)) {
      available.push(ingredient);
    } else {
      missing.push(ingredient);
    }
  }

  const matchPercentage = getMatchPercentage(available.length, requiredIngredients.length);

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
