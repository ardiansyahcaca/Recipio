import { useCallback, useMemo } from 'react';

import { useApp } from '@/src/context/AppContext';
import { MealDBError } from '@/src/services/mealdb';
import type { Language } from '@/src/types/recipe';

import { en } from './en';
import { id, type TranslationKey } from './id';

export type { Language, TranslationKey };

const DICTIONARIES: Record<Language, Record<TranslationKey, string>> = { id, en };

/** Display labels for TheMealDB categories. The API value itself is never changed. */
const CATEGORY_LABELS: Record<Language, Record<string, string>> = {
  id: {
    Beef: 'Daging Sapi',
    Breakfast: 'Sarapan',
    Chicken: 'Ayam',
    Dessert: 'Hidangan Penutup',
    Goat: 'Daging Kambing',
    Lamb: 'Daging Domba',
    Miscellaneous: 'Aneka Ragam',
    Pasta: 'Pasta',
    Pork: 'Daging Babi',
    Seafood: 'Hasil Laut',
    Side: 'Pelengkap',
    Starter: 'Pembuka',
    Vegan: 'Vegan',
    Vegetarian: 'Vegetarian',
    Uncategorized: 'Lainnya',
  },
  en: {},
};

export function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match
  );
}

export function translate(
  language: Language,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const template = DICTIONARIES[language][key] ?? DICTIONARIES.id[key] ?? key;
  return interpolate(template, params);
}

/** Translate a category name for display only. Unknown names fall back to the API value. */
export function categoryLabel(language: Language, name: string): string {
  return CATEGORY_LABELS[language][name] ?? name;
}

/** Short duration label such as "25 mnt" or "1 j 20 mnt". */
export function formatMinutes(minutes: number | null | undefined, language: Language): string {
  if (!minutes || minutes <= 0) return '';
  const min = translate(language, 'common.min');
  const hour = translate(language, 'common.hour');
  if (minutes < 60) return `${minutes} ${min}`;
  const h = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${h} ${hour} ${rest} ${min}` : `${h} ${hour}`;
}

export function useTranslation() {
  const { language } = useApp();
  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(language, key, params),
    [language]
  );
  /** Pick a plural key: tc(one, other, count, params). */
  const tc = useCallback(
    (
      one: TranslationKey,
      other: TranslationKey,
      count: number,
      params?: Record<string, string | number>
    ) => translate(language, count === 1 ? one : other, { count, ...params }),
    [language]
  );
  const errorText = useCallback(
    (error: unknown) => {
      if (error instanceof MealDBError) {
        return translate(language, `errors.${error.code}`);
      }
      if (error instanceof Error && error.message) return error.message;
      return translate(language, 'errors.generic');
    },
    [language]
  );
  return useMemo(
    () => ({ t, tc, language, errorText }),
    [t, tc, language, errorText]
  );
}
