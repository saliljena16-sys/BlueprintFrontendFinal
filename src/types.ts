export interface Ingredient {
  idIngredient: string;
  strIngredient: string;
}

export interface Meal {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
}

export interface Recipe extends Meal {
  strInstructions: string;
  strArea: string;
  strCategory: string;
  strYoutube: string;
  [key: `strIngredient${number}` | `strMeasure${number}`]: string | null | undefined;
}

export interface RecipeIngredient {
  name: string;
  measure: string;
}
