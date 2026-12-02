# FridgeToFood

FridgeToFood helps you decide what to cook with ingredients you already have. Add ingredients to your fridge, find recipes from TheMealDB, and open a recipe to see what you have, what you're missing, and how to make it. Fridge ingredients and saved recipes are stored in the current browser.

## Run locally

With Node.js 24 or newer, run:

```bash
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). You need an internet connection to fetch ingredients and recipes. The app uses TheMealDB's public API and needs no environment variables.

## Features

- **My Fridge** at `/` lets you add or remove ingredients, find recipes, filter by category, and sort by ingredient match.
- **Saved Recipes** at `/saved` lets you revisit and remove favorites.
- **Recipe details** at `/recipes/:mealId` show the ingredient match percentage and cooking instructions.

## Checks

```bash
npm run lint
npm run build
```

React and TypeScript power the app, Vite builds it, and React Router handles navigation. `vercel.json` lets Vercel serve saved-recipe and recipe-detail URLs when opened directly.
