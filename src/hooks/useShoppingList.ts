import { useMemo } from 'react';

import { useApp } from '@/src/context/AppContext';
import type { ShoppingItem } from '@/src/types/recipe';

export type ShoppingGroup = {
  key: string;
  /** Recipe name for recipe groups; null for items added by hand. */
  recipeName: string | null;
  items: ShoppingItem[];
};

export function useShoppingList() {
  const {
    shopping,
    addToShoppingList,
    toggleShoppingPurchased,
    removeShoppingItem,
    clearPurchased,
  } = useApp();

  const groups = useMemo<ShoppingGroup[]>(() => {
    const map = new Map<string, ShoppingGroup>();
    for (const item of shopping) {
      const key = item.recipeId ? `recipe:${item.recipeId}` : 'manual';
      let group = map.get(key);
      if (!group) {
        group = {
          key,
          recipeName: item.recipeId ? item.recipeName ?? null : null,
          items: [],
        };
        map.set(key, group);
      }
      group.items.push(item);
    }
    return Array.from(map.values()).map((group) => ({
      ...group,
      items: [...group.items].sort((a, b) => {
        if (a.purchased !== b.purchased) return a.purchased ? 1 : -1;
        return a.createdAt - b.createdAt;
      }),
    }));
  }, [shopping]);

  const purchasedCount = useMemo(() => shopping.filter((i) => i.purchased).length, [shopping]);
  const pendingCount = shopping.length - purchasedCount;

  return {
    shopping,
    groups,
    purchasedCount,
    pendingCount,
    addToShoppingList,
    toggleShoppingPurchased,
    removeShoppingItem,
    clearPurchased,
  };
}
