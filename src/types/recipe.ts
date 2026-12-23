export type RawMeal = {
  idMeal?: string | null;
  strMeal?: string | null;
  strCategory?: string | null;
  strArea?: string | null;
  strInstructions?: string | null;
  strMealThumb?: string | null;
  strTags?: string | null;
  strYoutube?: string | null;
  strSource?: string | null;
  [key: string]: unknown;
};

export type RawCategory = {
  idCategory?: string | null;
  strCategory?: string | null;
  strCategoryThumb?: string | null;
  strCategoryDescription?: string | null;
};

export type Ingredient = {
  name: string;
  measure: string;
};

export type Recipe = {
  id: string;
  name: string;
  category: string;
  area: string;
  instructions: string;
  steps: string[];
  thumb: string;
  tags: string[];
  youtube: string | null;
  sourceUrl: string | null;
  ingredients: Ingredient[];
  /** Estimated cooking time in minutes, derived from ingredients and steps. */
  timeMinutes: number;
};

export type RecipeSummary = {
  id: string;
  name: string;
  thumb: string;
  category: string;
  area: string;
  timeMinutes: number;
  viewedAt: number;
};

export type Category = {
  id: string;
  name: string;
  thumb: string;
  description: string;
};

export type ShoppingItem = {
  id: string;
  name: string;
  recipeId: string | null;
  recipeName: string | null;
  purchased: boolean;
  createdAt: number;
};

export type ShoppingInput = {
  name: string;
  recipeId?: string | null;
  recipeName?: string | null;
};

export type CookingSession = {
  id: string;
  recipeId: string;
  recipeName: string;
  completedAt: number;
};

export type ThemePreference = 'light' | 'dark' | 'system';

export type Language = 'id' | 'en';

export type Profile = {
  name: string;
  theme: ThemePreference;
  language: Language;
};
