import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryChipRow } from '@/src/components/CategoryCard';
import { EmptyState } from '@/src/components/EmptyState';
import { RecipeGridSkeleton } from '@/src/components/LoadingSkeleton';
import { RecipeCard } from '@/src/components/RecipeCard';
import { SearchBar } from '@/src/components/SearchBar';
import { SegmentedControl } from '@/src/components/SegmentedControl';
import { fonts, spacing, type } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { categoryLabel, useTranslation } from '@/src/localization';
import {
  filterMealsByCategory,
  filterMealsByIngredient,
  getCategories,
  getPopularMeals,
  isAbortError,
  searchMeals,
} from '@/src/services/mealdb';
import type { Category, Recipe } from '@/src/types/recipe';

type SearchMode = 'name' | 'ingredient';

const DEBOUNCE_MS = 420;

export default function ExploreScreen() {
  const { colors } = useApp();
  const { t, tc, language, errorText } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ category?: string; q?: string }>();

  const [query, setQuery] = useState(typeof params.q === 'string' ? params.q : '');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [mode, setMode] = useState<SearchMode>('name');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    typeof params.category === 'string' ? params.category : null
  );
  const [categories, setCategories] = useState<Category[]>([]);
  const [results, setResults] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [resultLabel, setResultLabel] = useState<string | null>(null);

  // Sync params passed from other screens (for example Home).
  const paramCategory = typeof params.category === 'string' ? params.category : undefined;
  const paramQuery = typeof params.q === 'string' ? params.q : undefined;
  useEffect(() => {
    if (paramCategory) {
      setSelectedCategory(paramCategory);
    }
  }, [paramCategory]);
  useEffect(() => {
    if (paramQuery) {
      setQuery(paramQuery);
    }
  }, [paramQuery]);

  // Debounce text queries so we do not call the API on every key press.
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === debouncedQuery) return;
    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, debouncedQuery]);

  // Load categories from the API once.
  useEffect(() => {
    const controller = new AbortController();
    getCategories({ signal: controller.signal })
      .then((list) => {
        if (!controller.signal.aborted) setCategories(list);
      })
      .catch(() => {
        // Category chips are optional; search still works.
      });
    return () => controller.abort();
  }, []);

  // Load recipes when the debounced query, mode or category changes.
  useEffect(() => {
    const controller = new AbortController();
    const q = debouncedQuery.trim();
    setLoading(true);
    setError(null);

    const load = async (): Promise<{ recipes: Recipe[]; label: string | null }> => {
      if (q) {
        if (mode === 'ingredient') {
          const recipes = await filterMealsByIngredient(q, { signal: controller.signal, language });
          return { recipes, label: t('explore.withIngredient', { q }) };
        }
        const recipes = await searchMeals(q, { signal: controller.signal, language });
        return { recipes, label: t('explore.resultsFor', { q }) };
      }
      if (selectedCategory) {
        const recipes = await filterMealsByCategory(selectedCategory, {
          signal: controller.signal,
          language,
        });
        return {
          recipes,
          label: t('explore.categoryRecipes', { category: categoryLabel(language, selectedCategory) }),
        };
      }
      const recipes = await getPopularMeals({ signal: controller.signal, language }, 16);
      return { recipes, label: null };
    };

    load()
      .then(({ recipes, label }) => {
        if (controller.signal.aborted) return;
        setResults(recipes);
        setResultLabel(label);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setResults([]);
        setError(errorText(err));
        setLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, mode, selectedCategory, retryKey, language]);

  const retry = useCallback(() => setRetryKey((k) => k + 1), []);

  const handleSubmit = useCallback((text: string) => {
    setDebouncedQuery(text.trim());
  }, []);

  const clearAll = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
    setSelectedCategory(null);
  }, []);

  const handleSelectCategory = useCallback(
    (category: string | null) => {
      setSelectedCategory(category);
      // Category browsing takes over from a text query.
      if (category !== null && query) {
        setQuery('');
        setDebouncedQuery('');
      }
    },
    [query]
  );

  const handleChangeText = useCallback((text: string) => {
    setQuery(text);
    if (text.trim().length === 0) {
      setDebouncedQuery('');
    }
  }, []);

  const columns = width >= 700 ? 3 : 2;
  const cardWidth = useMemo(() => {
    const horizontalPadding = spacing.xl * 2;
    const gap = spacing.md;
    return Math.floor((width - horizontalPadding - gap * (columns - 1)) / columns);
  }, [width, columns]);

  const isSearching = debouncedQuery.length > 0 || query.trim().length > 0;

  const heading = isSearching
    ? debouncedQuery
      ? null
      : resultLabel
    : resultLabel;

  const listHeader = (
    <View>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{t('explore.title')}</Text>
        <SearchBar
          value={query}
          onChangeText={handleChangeText}
          onSubmit={handleSubmit}
          onClear={clearAll}
          placeholder={mode === 'name' ? t('explore.searchByName') : t('explore.searchByIngredient')}
        />
        <SegmentedControl<SearchMode>
          value={mode}
          onChange={(next) => {
            setMode(next);
            // Re-run the search immediately with the new mode.
            if (query.trim()) setDebouncedQuery(query.trim());
          }}
          options={([
            { value: 'name', label: t('explore.modeName') },
            { value: 'ingredient', label: t('explore.modeIngredient') },
          ] as const).map((option) => ({
            ...option,
            accessibilityLabel: t('explore.modeA11y', { mode: option.label }),
          }))}
        />
      </View>

      <View style={styles.chipsWrap}>
        <CategoryChipRow
          categories={categories}
          selected={isSearching ? null : selectedCategory}
          onSelect={handleSelectCategory}
          includeAll
        />
      </View>

      <View style={styles.resultHeader}>
        <Text style={[styles.resultLabel, { color: colors.text }]} numberOfLines={1}>
          {loading
            ? t('common.loading')
            : heading ?? t('explore.discover')}
        </Text>
        {!loading && !error ? (
          <Text style={[styles.resultCount, { color: colors.textSecondary }]}>
            {tc('common.recipeCount.one', 'common.recipeCount.other', results.length, {
              count: results.length,
            })}
          </Text>
        ) : null}
      </View>
    </View>
  );

  const emptyComponent = loading ? (
    <RecipeGridSkeleton />
  ) : error ? (
    <EmptyState
      icon="cloud-offline-outline"
      title={t('errors.loadExplore')}
      message={error}
      actionLabel={t('common.tryAgain')}
      onAction={retry}
    />
  ) : (
    <EmptyState
      icon={mode === 'ingredient' && debouncedQuery ? 'leaf-outline' : 'search-outline'}
      title={t('explore.noResultsTitle')}
      message={
        isSearching
          ? mode === 'ingredient' && debouncedQuery
            ? t('explore.noResultsIngredient', { q: debouncedQuery })
            : t('explore.noResultsSearch', { q: debouncedQuery })
          : t('explore.noResultsCategory')
      }
      actionLabel={isSearching || selectedCategory ? t('explore.clearFilters') : t('explore.searchRecipes')}
      onAction={() => {
        if (isSearching || selectedCategory) clearAll();
        else router.push('/');
      }}
    />
  );

  return (
    <View style={[styles.safe, { paddingTop: insets.top, backgroundColor: colors.bg }]}>
      <FlatList
        key={columns}
        data={loading ? [] : results}
        keyExtractor={(item) => item.id}
        numColumns={columns}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={emptyComponent}
        columnWrapperStyle={columns > 1 ? styles.column : undefined}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        renderItem={({ item, index }) => (
          <View style={styles.cell}>
            <RecipeCard recipe={item} width={cardWidth} index={index % 6} />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  listContent: {
    paddingBottom: spacing.xxl,
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  title: {
    ...type.h1,
    marginBottom: spacing.xs,
  },
  chipsWrap: {
    marginBottom: spacing.lg,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  resultLabel: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  resultCount: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
  },
  column: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  cell: {
    marginBottom: spacing.lg,
  },
});
