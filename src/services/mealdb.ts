import type { Category, Language, RawCategory, RawMeal, Recipe } from '@/src/types/recipe';
import { estimateTimeMinutes, extractIngredients, splitInstructions } from '@/src/utils/ingredients';

import { localizeRecipe, localizeRecipes } from './localize';
import { translateText } from './translate';

const BASE_URL = 'https://www.themealdb.com/api/json/v1/1';
const REQUEST_TIMEOUT_MS = 12000;

export type MealErrorCode = 'offline' | 'timeout' | 'http' | 'empty';

export class MealDBError extends Error {
  status?: number;
  code: MealErrorCode;
  constructor(message: string, code: MealErrorCode = 'offline', status?: number) {
    super(message);
    this.name = 'MealDBError';
    this.code = code;
    this.status = status;
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'AbortError' || error.message.toLowerCase().includes('aborted'))
  );
}

function cleanString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function cleanUrl(value: unknown): string | null {
  const s = cleanString(value);
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith('www.')) return `https://${s}`;
  return null;
}

/** Convert a raw TheMealDB meal into a safe, fully typed Recipe. */
export function normalizeMeal(raw: RawMeal | null | undefined): Recipe | null {
  if (!raw) return null;
  const id = cleanString(raw.idMeal);
  const name = cleanString(raw.strMeal);
  if (!id || !name) return null;

  const ingredients = extractIngredients(raw);
  const instructions = cleanString(raw.strInstructions);
  const steps = splitInstructions(instructions);
  const tags = cleanString(raw.strTags)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  return {
    id,
    name,
    category: cleanString(raw.strCategory) || 'Uncategorized',
    area: cleanString(raw.strArea) || 'International',
    instructions,
    steps,
    thumb: cleanString(raw.strMealThumb),
    tags,
    youtube: cleanUrl(raw.strYoutube),
    sourceUrl: cleanUrl(raw.strSource),
    ingredients,
    timeMinutes: estimateTimeMinutes(ingredients, steps),
  };
}

function normalizeCategory(raw: RawCategory | null | undefined): Category | null {
  if (!raw) return null;
  const name = cleanString(raw.strCategory);
  if (!name) return null;
  return {
    id: cleanString(raw.idCategory) || name.toLowerCase(),
    name,
    thumb: cleanString(raw.strCategoryThumb),
    description: cleanString(raw.strCategoryDescription),
  };
}

export type RequestOptions = {
  signal?: AbortSignal;
  /** Language for recipe content. Defaults to Indonesian. */
  language?: Language;
};

function contentLanguage(options?: RequestOptions): Language {
  return options?.language ?? 'id';
}

async function requestJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) {
      clearTimeout(timeoutId);
      const aborted = new Error('Aborted');
      aborted.name = 'AbortError';
      throw aborted;
    }
    options.signal.addEventListener('abort', onExternalAbort);
  }

  try {
    const response = await fetch(`${BASE_URL}/${path}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new MealDBError(`The recipe service answered with status ${response.status}.`, 'http', response.status);
    }
    return (await response.json()) as T;
  } catch (error) {
    if (timedOut) {
      throw new MealDBError('The request timed out. Check your connection and try again.', 'timeout');
    }
    if (isAbortError(error)) {
      const aborted = new Error('Aborted');
      aborted.name = 'AbortError';
      throw aborted;
    }
    if (error instanceof MealDBError) throw error;
    throw new MealDBError('Could not reach the recipe service. Check your internet connection.', 'offline');
  } finally {
    clearTimeout(timeoutId);
    options.signal?.removeEventListener('abort', onExternalAbort);
  }
}

function normalizeMealList(data: { meals?: RawMeal[] | null } | null): Recipe[] {
  const meals = Array.isArray(data?.meals) ? data.meals : [];
  return meals.map(normalizeMeal).filter((m): m is Recipe => m !== null);
}

/**
 * Small glossary so common Indonesian ingredients map to the English words
 * TheMealDB indexes. Other queries go through the translation service.
 */
const QUERY_GLOSSARY: Record<string, string> = {
  sapi: 'beef',
  daging: 'beef',
  kambing: 'lamb',
  domba: 'lamb',
  babi: 'pork',
  ayam: 'chicken',
  ikan: 'fish',
  udang: 'shrimp',
  cumi: 'squid',
  sayur: 'vegetables',
  sayuran: 'vegetables',
  nasi: 'rice',
  mie: 'noodles',
  telur: 'egg',
  keju: 'cheese',
  cokelat: 'chocolate',
  kue: 'cake',
  roti: 'bread',
  sup: 'soup',
  tahu: 'tofu',
  tempe: 'tempeh',
  santan: 'coconut milk',
};

/**
 * TheMealDB only understands English queries. Translate an Indonesian query
 * to English before calling the API. English queries pass through unchanged.
 */
async function toEnglishQuery(raw: string, language: Language): Promise<string> {
  const query = raw.trim();
  if (!query || language !== 'id') return query;
  const glossary = QUERY_GLOSSARY[query.toLowerCase()];
  if (glossary) return glossary;
  try {
    return await translateText(query, { from: 'id', to: 'en' });
  } catch {
    return query;
  }
}

export async function searchMeals(query: string, options?: RequestOptions): Promise<Recipe[]> {
  const q = query.trim();
  if (!q) return [];
  const language = contentLanguage(options);
  const englishQuery = await toEnglishQuery(q, language);
  const data = await requestJson<{ meals?: RawMeal[] | null }>(
    `search.php?s=${encodeURIComponent(englishQuery)}`,
    options
  );
  return localizeRecipes(normalizeMealList(data), language);
}

export async function lookupMeal(id: string, options?: RequestOptions): Promise<Recipe | null> {
  const cleanId = id.trim();
  if (!cleanId) return null;
  const language = contentLanguage(options);
  const data = await requestJson<{ meals?: RawMeal[] | null }>(
    `lookup.php?i=${encodeURIComponent(cleanId)}`,
    options
  );
  const meal = Array.isArray(data?.meals) ? data.meals[0] : null;
  const recipe = normalizeMeal(meal);
  return recipe ? localizeRecipe(recipe, language) : null;
}

export async function getCategories(options?: RequestOptions): Promise<Category[]> {
  const data = await requestJson<{ categories?: RawCategory[] | null }>('categories.php', options);
  const list = Array.isArray(data?.categories) ? data.categories : [];
  return list.map(normalizeCategory).filter((c): c is Category => c !== null);
}

async function fetchMealsByCategory(
  category: string,
  options?: RequestOptions
): Promise<Recipe[]> {
  const value = category.trim();
  if (!value) return [];
  const data = await requestJson<{ meals?: RawMeal[] | null }>(
    `filter.php?c=${encodeURIComponent(value)}`,
    options
  );
  return normalizeMealList(data);
}

export async function filterMealsByCategory(
  category: string,
  options?: RequestOptions
): Promise<Recipe[]> {
  const list = await fetchMealsByCategory(category, options);
  return localizeRecipes(list, contentLanguage(options));
}

export async function filterMealsByIngredient(
  ingredient: string,
  options?: RequestOptions
): Promise<Recipe[]> {
  const value = ingredient.trim();
  if (!value) return [];
  const language = contentLanguage(options);
  const englishIngredient = await toEnglishQuery(value, language);
  const data = await requestJson<{ meals?: RawMeal[] | null }>(
    `filter.php?i=${encodeURIComponent(englishIngredient)}`,
    options
  );
  return localizeRecipes(normalizeMealList(data), language);
}

export async function getRandomMeal(options?: RequestOptions): Promise<Recipe | null> {
  const data = await requestJson<{ meals?: RawMeal[] | null }>('random.php', options);
  const meal = Array.isArray(data?.meals) ? data.meals[0] : null;
  const recipe = normalizeMeal(meal);
  return recipe ? localizeRecipe(recipe, contentLanguage(options)) : null;
}

const POPULAR_CATEGORIES = ['Beef', 'Chicken', 'Dessert', 'Seafood'];

/**
 * TheMealDB has no popularity endpoint. Build a varied list from filter results
 * of a few common categories, interleaved so the list does not repeat one category.
 */
export async function getPopularMeals(options?: RequestOptions, limit = 10): Promise<Recipe[]> {
  const language = contentLanguage(options);
  const results = await Promise.all(
    POPULAR_CATEGORIES.map((category) =>
      fetchMealsByCategory(category, options).catch((error) => {
        if (isAbortError(error)) throw error;
        return [] as Recipe[];
      })
    )
  );

  // filter.php results omit the category field, so restore the category we queried.
  const lists = results.map((list, i) =>
    list.slice(0, 5).map((recipe) => ({ ...recipe, category: POPULAR_CATEGORIES[i] }))
  );
  const merged: Recipe[] = [];
  const maxLen = Math.max(0, ...lists.map((l) => l.length));
  const seen = new Set<string>();

  for (let i = 0; i < maxLen && merged.length < limit; i++) {
    for (const list of lists) {
      const recipe = list[i];
      if (recipe && !seen.has(recipe.id)) {
        seen.add(recipe.id);
        merged.push(recipe);
        if (merged.length >= limit) break;
      }
    }
  }

  if (merged.length === 0) {
    throw new MealDBError('No recipes were found. Try again in a moment.', 'empty');
  }
  return localizeRecipes(merged, language);
}
