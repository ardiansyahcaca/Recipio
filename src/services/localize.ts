import type { Language, Recipe } from '@/src/types/recipe';

import { translateBatch, type TranslateDirection } from './translate';

const TO_INDONESIAN: TranslateDirection = { from: 'en', to: 'id' };

/**
 * Translate the visible recipe content (name, steps, tags, ingredients and
 * measures) into Indonesian in one batched request. English recipes are
 * returned unchanged. If translation fails, the original text is kept.
 */
export async function localizeRecipes(recipes: Recipe[], language: Language): Promise<Recipe[]> {
  if (language !== 'id' || recipes.length === 0) return recipes;

  const texts: string[] = [];
  const spans = recipes.map((recipe) => {
    const start = texts.length;
    texts.push(recipe.name);
    texts.push(recipe.area);
    for (const step of recipe.steps) texts.push(step);
    for (const tag of recipe.tags) texts.push(tag);
    for (const ingredient of recipe.ingredients) {
      texts.push(ingredient.name);
      texts.push(ingredient.measure);
    }
    return { start, end: texts.length };
  });

  const translated = await translateBatch(texts, TO_INDONESIAN);

  return recipes.map((recipe, index) => {
    const { start, end } = spans[index];
    const slice = translated.slice(start, end);
    let p = 0;

    const name = slice[p++] || recipe.name;
    const area = slice[p++] || recipe.area;
    const steps = recipe.steps.map((original) => {
      const value = slice[p++];
      return value && value.trim() ? value : original;
    });
    const tags = recipe.tags.map((original) => {
      const value = slice[p++];
      return value && value.trim() ? value : original;
    });
    const ingredients = recipe.ingredients.map((ingredient) => {
      const localName = slice[p++] || ingredient.name;
      const localMeasure = slice[p++] || '';
      return {
        name: localName.trim() ? localName : ingredient.name,
        measure: ingredient.measure ? localMeasure : '',
      };
    });

    return {
      ...recipe,
      name,
      area,
      steps,
      tags,
      ingredients,
      instructions: steps.length > 0 ? steps.join('\n') : recipe.instructions,
    };
  });
}

export async function localizeRecipe(recipe: Recipe, language: Language): Promise<Recipe> {
  const [localized] = await localizeRecipes([recipe], language);
  return localized;
}
