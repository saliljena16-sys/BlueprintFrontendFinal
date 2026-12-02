    import { useState, useEffect } from "react";
    import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router";
    import type { Ingredient, Meal } from "./types";
    import RecipeDetails from "./components/RecipeDetails";
    import "./App.css";

    function App() {
    const navigate = useNavigate();
    const location = useLocation();
    const [ingredients, setIngredients] = useState<Ingredient[]>([]);
    const [selected, setSelected] = useState("");
    const [fridge, setFridge] = useState<string[]>(() => {
      try {
        const saved: unknown = JSON.parse(
          localStorage.getItem("fridgetofood:fridge") ?? "[]"
        );
        return Array.isArray(saved)
          ? saved.filter((item) => typeof item === "string")
          : [];
      } catch {
        return [];
      }
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [recipes, setRecipes] = useState<Meal[]>([]);
    const [recipeLoading, setRecipeLoading] = useState(false);
    const [recipeError, setRecipeError] = useState("");

    const [favorites, setFavorites] = useState<Meal[]>(() => {
    const saved = localStorage.getItem("favorites");

    if (saved) {
    try {
    return JSON.parse(saved);
    } catch {
    return [];
    }
    }

    return [];
    });

    useEffect(() => {
    async function fetchIngredients() {
    try {
    const response = await fetch(
    "https://www.themealdb.com/api/json/v1/1/list.php?i=list"
    );

    if (!response.ok) {
    throw new Error("Failed to fetch ingredients");
    }

    const data = await response.json();

    if (data.meals) {
    setIngredients(data.meals);
    }
    } catch {
    setError("Could not load ingredients.");
    } finally {
    setLoading(false);
    }
    }

    fetchIngredients();
    }, []);

    useEffect(() => {
    localStorage.setItem("favorites", JSON.stringify(favorites));
    }, [favorites]);

    useEffect(() => {
      try {
        localStorage.setItem("fridgetofood:fridge", JSON.stringify(fridge));
      } catch {
        // Keep the current fridge in memory if saving is unavailable.
      }
    }, [fridge]);

    function addIngredient() {
    let validIngredient = "";

    for (const ingredient of ingredients) {
    if (
    ingredient.strIngredient.toLowerCase() ===
    selected.trim().toLowerCase()
    ) {
    validIngredient = ingredient.strIngredient;
    break;
    }
    }

    if (validIngredient === "") {
    setError("Please select a valid ingredient.");
    return;
    }

    if (fridge.includes(validIngredient)) {
    setError("This ingredient is already in your fridge.");
    return;
    }

    const updatedFridge = [...fridge];
    updatedFridge.push(validIngredient);

    setFridge(updatedFridge);
    setSelected("");
    setError("");
    setRecipes([]);
    setRecipeError("");
    }

    function removeIngredient(name: string) {
    const updatedFridge: string[] = [];

    for (const ingredient of fridge) {
    if (ingredient !== name) {
    updatedFridge.push(ingredient);
    }
    }

    setFridge(updatedFridge);
    setRecipes([]);
    setRecipeError("");
    setError("");
    }

    async function findRecipes() {
    if (fridge.length === 0) {
    setRecipeError("Please add an ingredient first.");
    return;
    }

    setRecipeLoading(true);
    setRecipeError("");
    setRecipes([]);

    try {
    const allRecipes: Meal[] = [];

    for (const ingredient of fridge) {
    const response = await fetch(
    "https://www.themealdb.com/api/json/v1/1/filter.php?i=" +
    encodeURIComponent(ingredient)
    );

    if (!response.ok) {
    throw new Error("Failed to fetch recipes");
    }

    const data = await response.json();

    if (data.meals) {
    for (const meal of data.meals) {
    let duplicate = false;

    for (const existingMeal of allRecipes) {
    if (existingMeal.idMeal === meal.idMeal) {
    duplicate = true;
    break;
    }
    }

    if (!duplicate) {
    allRecipes.push(meal);
    }
    }
    }
    }

    setRecipes(allRecipes);

    if (allRecipes.length === 0) {
    setRecipeError("No matching recipes found.");
    }
    } catch {
    setRecipeError("Could not load recipes.");
    } finally {
    setRecipeLoading(false);
    }
    }

    function isFavorite(meal: Meal) {
    for (const favorite of favorites) {
    if (favorite.idMeal === meal.idMeal) {
    return true;
    }
    }

    return false;
    }

    function toggleFavorite(meal: Meal) {
    const updatedFavorites: Meal[] = [];

    if (isFavorite(meal)) {
    for (const favorite of favorites) {
    if (favorite.idMeal !== meal.idMeal) {
    updatedFavorites.push(favorite);
    }
    }
    } else {
    for (const favorite of favorites) {
    updatedFavorites.push(favorite);
    }

    updatedFavorites.push(meal);
    }

    setFavorites(updatedFavorites);
    }

    function getFavoriteText(meal: Meal) {
    if (isFavorite(meal)) {
    return "♥ Saved";
    }

    return "♡ Save Recipe";
    }

    function openRecipe(meal: Meal) {
      navigate("/recipes/" + encodeURIComponent(meal.idMeal), {
        state: { fromRecipeList: true }
      });
      window.scrollTo(0, 0);
    }

    function closeRecipe() {
      if (location.state?.fromRecipeList === true) {
        navigate(-1);
      } else {
        navigate("/", { replace: true });
      }
    }

    let findButtonText = "Find Recipes";

    if (recipeLoading) {
    findButtonText = "Finding Recipes...";
    }

    return (
    <div className="app">
    <header>
    <h1>FridgeToFood</h1>
    <p>From your fridge to your plate.</p>

    <nav className="navigation" aria-label="Main navigation">
    <NavLink to="/" end>
    My Fridge
    </NavLink>

    <NavLink to="/saved">
    ♥ Saved Recipes ({favorites.length})
    </NavLink>
    </nav>
    </header>

    <Routes>
    <Route path="/recipes/:mealId" element={
      <RecipeDetails
        key={location.pathname}
        fridge={fridge}
        favorites={favorites}
        onFavorite={toggleFavorite}
        onBack={closeRecipe}
      />
    } />
    <Route path="/saved" element={
    <section className="recipes">
    <h2>Saved Recipes</h2>

    {favorites.length === 0 && (
    <p>You haven't saved any recipes yet.</p>
    )}

    <div className="recipe-grid">
    {favorites.map((meal) => (
    <div className="recipe-card" key={meal.idMeal}>
    <img
      src={meal.strMealThumb}
      alt={meal.strMeal}
    />

    <h3>{meal.strMeal}</h3>

    <div className="recipe-buttons">
      <button onClick={() => openRecipe(meal)}>
        View Recipe
      </button>

      <button
        className="remove-button"
        onClick={() => toggleFavorite(meal)}
      >
        Remove Favorite
      </button>
    </div>
    </div>
    ))}
    </div>
    </section>
    } />

    <Route path="/" element={
    <div>
    <section className="fridge">
    <h2>What's in your fridge?</h2>
    <p>Add ingredients you already have at home.</p>

    {loading && <p>Loading ingredients...</p>}

    {error && <p className="error">{error}</p>}

    <div className="ingredient-selector">
    <input
    type="text"
    list="ingredients"
    placeholder="Search for an ingredient..."
    value={selected}
    onChange={(event) =>
      setSelected(event.target.value)
    }
    />

    <datalist id="ingredients">
    {ingredients.map((ingredient) => (
      <option
        key={ingredient.idIngredient}
        value={ingredient.strIngredient}
      />
    ))}
    </datalist>

    <button
    onClick={addIngredient}
    disabled={loading || recipeLoading}
    >
    Add
    </button>
    </div>

    <h3>My Ingredients ({fridge.length})</h3>

    {fridge.length === 0 && (
    <p>Your fridge is empty. Add some ingredients!</p>
    )}

    <div className="ingredient-grid">
    {fridge.map((name) => (
    <div className="ingredient-card" key={name}>
      <img
        src={
          "https://www.themealdb.com/images/ingredients/" +
          encodeURIComponent(name) +
          ".png"
        }
        alt={name}
      />

      <p>{name}</p>

      <button
        className="remove-button"
        onClick={() => removeIngredient(name)}
        disabled={recipeLoading}
      >
        Remove
      </button>
    </div>
    ))}
    </div>

    <button
    className="find-recipes"
    onClick={findRecipes}
    disabled={fridge.length === 0 || recipeLoading}
    >
    {findButtonText}
    </button>
    </section>

    <section className="recipes">
    <h2>Recipe Recommendations</h2>

    {recipeLoading && (
    <p>Finding delicious recipes...</p>
    )}

    {recipeError && (
    <p className="error">{recipeError}</p>
    )}

    {recipes.length > 0 && (
    <p>{recipes.length} recipes found!</p>
    )}

    {recipes.length === 0 &&
    !recipeLoading &&
    !recipeError && (
    <p>
      Add ingredients and click Find Recipes
      to get started.
    </p>
    )}

    <div className="recipe-grid">
    {recipes.map((meal) => (
    <div className="recipe-card" key={meal.idMeal}>
      <img
        src={meal.strMealThumb}
        alt={meal.strMeal}
      />

      <h3>{meal.strMeal}</h3>

      <div className="recipe-buttons">
        <button onClick={() => openRecipe(meal)}>
          View Recipe
        </button>

        <button onClick={() => toggleFavorite(meal)}>
          {getFavoriteText(meal)}
        </button>
      </div>
    </div>
    ))}
    </div>
    </section>
    </div>
    } />
    <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </div>
    );
    }

    export default App;
