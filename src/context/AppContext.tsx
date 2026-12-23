import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';

import { palette, type ThemeColors } from '@/src/constants/theme';
import type {
  CookingSession,
  Language,
  Profile,
  Recipe,
  RecipeSummary,
  ShoppingInput,
  ShoppingItem,
  ThemePreference,
} from '@/src/types/recipe';
import { normalizeIngredientName } from '@/src/utils/ingredients';
import { loadJSON, saveJSON, STORAGE_KEYS } from '@/src/utils/storage';

const DEFAULT_PROFILE: Profile = { name: '', theme: 'system', language: 'id' };
const MAX_RECENT = 12;
const MAX_HISTORY = 50;

type ShoppingResult = { added: number; skipped: number };

type AppContextValue = {
  hydrated: boolean;
  colors: ThemeColors;
  isDark: boolean;
  profile: Profile;
  language: Language;
  favorites: Recipe[];
  shopping: ShoppingItem[];
  recent: RecipeSummary[];
  history: CookingSession[];
  isFavorite: (id: string) => boolean;
  toggleFavorite: (recipe: Recipe) => void;
  addToShoppingList: (items: ShoppingInput[]) => ShoppingResult;
  toggleShoppingPurchased: (id: string) => void;
  removeShoppingItem: (id: string) => void;
  clearPurchased: () => void;
  addRecent: (recipe: Recipe) => void;
  recordCooking: (recipe: Recipe) => void;
  setProfileName: (name: string) => void;
  setThemePreference: (theme: ThemePreference) => void;
  setLanguage: (language: Language) => void;
  clearHistory: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

function isRecipe(value: unknown): value is Recipe {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<Recipe>;
  return typeof r.id === 'string' && typeof r.name === 'string';
}

function isTheme(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

function isLanguage(value: unknown): value is Language {
  return value === 'id' || value === 'en';
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();

  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [favorites, setFavorites] = useState<Recipe[]>([]);
  const [shopping, setShopping] = useState<ShoppingItem[]>([]);
  const [recent, setRecent] = useState<RecipeSummary[]>([]);
  const [history, setHistory] = useState<CookingSession[]>([]);

  // Load persisted data once at startup.
  useEffect(() => {
    let active = true;
    (async () => {
      const [storedFavorites, storedShopping, storedRecent, storedHistory, storedProfile] =
        await Promise.all([
          loadJSON<unknown>(STORAGE_KEYS.favorites, []),
          loadJSON<unknown>(STORAGE_KEYS.shopping, []),
          loadJSON<unknown>(STORAGE_KEYS.recent, []),
          loadJSON<unknown>(STORAGE_KEYS.history, []),
          loadJSON<unknown>(STORAGE_KEYS.profile, DEFAULT_PROFILE),
        ]);
      if (!active) return;

      if (Array.isArray(storedFavorites)) {
        setFavorites(storedFavorites.filter(isRecipe));
      }
      if (Array.isArray(storedShopping)) {
        setShopping(
          storedShopping.filter(
            (item): item is ShoppingItem =>
              !!item &&
              typeof item === 'object' &&
              typeof (item as ShoppingItem).id === 'string' &&
              typeof (item as ShoppingItem).name === 'string'
          )
        );
      }
      if (Array.isArray(storedRecent)) {
        setRecent(
          storedRecent.filter(
            (item): item is RecipeSummary =>
              !!item && typeof (item as RecipeSummary).id === 'string'
          )
        );
      }
      if (Array.isArray(storedHistory)) {
        setHistory(
          storedHistory.filter(
            (item): item is CookingSession =>
              !!item && typeof (item as CookingSession).recipeId === 'string'
          )
        );
      }
      if (storedProfile && typeof storedProfile === 'object') {
        const p = storedProfile as Partial<Profile>;
        setProfile({
          name: typeof p.name === 'string' ? p.name : '',
          theme: isTheme(p.theme) ? p.theme : 'system',
          language: isLanguage(p.language) ? p.language : 'id',
        });
      }
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist on change, but only after startup hydration.
  const persist = useRef(false);
  useEffect(() => {
    if (!hydrated) return;
    if (!persist.current) {
      persist.current = true;
      return;
    }
    void saveJSON(STORAGE_KEYS.favorites, favorites);
  }, [hydrated, favorites]);
  useEffect(() => {
    if (!hydrated) return;
    void saveJSON(STORAGE_KEYS.shopping, shopping);
  }, [hydrated, shopping]);
  useEffect(() => {
    if (!hydrated) return;
    void saveJSON(STORAGE_KEYS.recent, recent);
  }, [hydrated, recent]);
  useEffect(() => {
    if (!hydrated) return;
    void saveJSON(STORAGE_KEYS.history, history);
  }, [hydrated, history]);
  useEffect(() => {
    if (!hydrated) return;
    void saveJSON(STORAGE_KEYS.profile, profile);
  }, [hydrated, profile]);

  const isDark = profile.theme === 'system' ? systemScheme === 'dark' : profile.theme === 'dark';
  const colors = isDark ? palette.dark : palette.light;

  const favoriteIds = useMemo(() => new Set(favorites.map((r) => r.id)), [favorites]);

  const isFavorite = useCallback((id: string) => favoriteIds.has(id), [favoriteIds]);

  const toggleFavorite = useCallback((recipe: Recipe) => {
    setFavorites((prev) =>
      prev.some((r) => r.id === recipe.id)
        ? prev.filter((r) => r.id !== recipe.id)
        : [recipe, ...prev]
    );
  }, []);

  const addToShoppingList = useCallback((items: ShoppingInput[]): ShoppingResult => {
    let added = 0;
    let skipped = 0;
    setShopping((prev) => {
      const existing = new Set(
        prev.map((item) => `${item.recipeId ?? 'manual'}|${normalizeIngredientName(item.name)}`)
      );
      const next = [...prev];
      for (const input of items) {
        const name = input.name.trim();
        if (!name) continue;
        const recipeId = input.recipeId ?? null;
        const key = `${recipeId ?? 'manual'}|${normalizeIngredientName(name)}`;
        if (existing.has(key)) {
          skipped += 1;
          continue;
        }
        existing.add(key);
        next.push({
          id: makeId('item'),
          name,
          recipeId,
          recipeName: input.recipeName?.trim() || null,
          purchased: false,
          createdAt: Date.now(),
        });
        added += 1;
      }
      return added > 0 ? next : prev;
    });
    return { added, skipped };
  }, []);

  const toggleShoppingPurchased = useCallback((id: string) => {
    setShopping((prev) =>
      prev.map((item) => (item.id === id ? { ...item, purchased: !item.purchased } : item))
    );
  }, []);

  const removeShoppingItem = useCallback((id: string) => {
    setShopping((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearPurchased = useCallback(() => {
    setShopping((prev) => prev.filter((item) => !item.purchased));
  }, []);

  const addRecent = useCallback((recipe: Recipe) => {
    const summary: RecipeSummary = {
      id: recipe.id,
      name: recipe.name,
      thumb: recipe.thumb,
      category: recipe.category,
      area: recipe.area,
      timeMinutes: recipe.timeMinutes,
      viewedAt: Date.now(),
    };
    setRecent((prev) => [summary, ...prev.filter((r) => r.id !== recipe.id)].slice(0, MAX_RECENT));
  }, []);

  const recordCooking = useCallback((recipe: Recipe) => {
    const session: CookingSession = {
      id: makeId('session'),
      recipeId: recipe.id,
      recipeName: recipe.name,
      completedAt: Date.now(),
    };
    setHistory((prev) => [session, ...prev].slice(0, MAX_HISTORY));
  }, []);

  const setProfileName = useCallback((name: string) => {
    setProfile((prev) => ({ ...prev, name: name.trim().slice(0, 40) }));
  }, []);

  const setThemePreference = useCallback((theme: ThemePreference) => {
    setProfile((prev) => ({ ...prev, theme }));
  }, []);

  const setLanguage = useCallback((language: Language) => {
    setProfile((prev) => ({ ...prev, language }));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      colors,
      isDark,
      profile,
      language: profile.language,
      favorites,
      shopping,
      recent,
      history,
      isFavorite,
      toggleFavorite,
      addToShoppingList,
      toggleShoppingPurchased,
      removeShoppingItem,
      clearPurchased,
      addRecent,
      recordCooking,
      setProfileName,
      setThemePreference,
      setLanguage,
      clearHistory,
    }),
    [
      hydrated,
      colors,
      isDark,
      profile,
      favorites,
      shopping,
      recent,
      history,
      isFavorite,
      toggleFavorite,
      addToShoppingList,
      toggleShoppingPurchased,
      removeShoppingItem,
      clearPurchased,
      addRecent,
      recordCooking,
      setProfileName,
      setThemePreference,
      setLanguage,
      clearHistory,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
