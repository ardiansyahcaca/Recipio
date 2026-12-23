import { useCallback } from 'react';

import { useApp } from '@/src/context/AppContext';
import type { Recipe } from '@/src/types/recipe';

export function useFavorites() {
  const { favorites, isFavorite, toggleFavorite } = useApp();
  const removeFavorite = useCallback(
    (recipe: Recipe) => {
      if (isFavorite(recipe.id)) toggleFavorite(recipe);
    },
    [isFavorite, toggleFavorite]
  );
  return { favorites, isFavorite, toggleFavorite, removeFavorite };
}
