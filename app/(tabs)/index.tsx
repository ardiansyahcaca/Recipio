import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryCard } from '@/src/components/CategoryCard';
import { EmptyState } from '@/src/components/EmptyState';
import { FavoriteButton } from '@/src/components/FavoriteButton';
import { HorizontalCardsSkeleton, Skeleton } from '@/src/components/LoadingSkeleton';
import { RecipeRow } from '@/src/components/RecipeRow';
import { RecipeTile } from '@/src/components/RecipeTile';
import { SearchBar } from '@/src/components/SearchBar';
import { SectionHeader } from '@/src/components/SectionHeader';
import { absoluteFill, fonts, radius, spacing, type } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { categoryLabel, formatMinutes, useTranslation } from '@/src/localization';
import {
  getCategories,
  getPopularMeals,
  getRandomMeal,
  isAbortError,
} from '@/src/services/mealdb';
import type { Category, Recipe, RecipeSummary } from '@/src/types/recipe';

function summaryToRecipe(summary: RecipeSummary): Recipe {
  return {
    id: summary.id,
    name: summary.name,
    category: summary.category,
    area: summary.area,
    instructions: '',
    steps: [],
    thumb: summary.thumb,
    tags: [],
    youtube: null,
    sourceUrl: null,
    ingredients: [],
    timeMinutes: summary.timeMinutes,
  };
}

type HomeData = {
  popular: Recipe[];
  categories: Category[];
};

export default function HomeScreen() {
  const { colors, recent } = useApp();
  const { t, language, errorText } = useTranslation();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  const [data, setData] = useState<HomeData | null>(null);
  const [random, setRandom] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [randomLoading, setRandomLoading] = useState(false);

  const loadHome = useCallback(
    async (signal?: AbortSignal, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const [popular, categories, randomMeal] = await Promise.all([
          getPopularMeals({ signal, language }, 12),
          getCategories({ signal }).catch((err) => {
            if (isAbortError(err)) throw err;
            return [] as Category[];
          }),
          getRandomMeal({ signal, language }).catch((err) => {
            if (isAbortError(err)) throw err;
            return null;
          }),
        ]);
        if (signal?.aborted) return;
        setData({ popular, categories });
        setRandom(randomMeal);
      } catch (err) {
        if (isAbortError(err)) return;
        setError(errorText(err));
      } finally {
        if (signal?.aborted) return;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [errorText, language]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadHome(controller.signal);
    return () => controller.abort();
  }, [loadHome]);

  const shuffleRandom = useCallback(async () => {
    if (randomLoading) return;
    setRandomLoading(true);
    try {
      const meal = await getRandomMeal({ language });
      if (meal) setRandom(meal);
    } catch {
      // Keep the previous recommendation when the request fails.
    } finally {
      setRandomLoading(false);
    }
  }, [randomLoading, language]);

  const onRefresh = useCallback(() => {
    void loadHome(undefined, true);
  }, [loadHome]);

  const goToExplore = useCallback((category?: string, query?: string) => {
    router.push({
      pathname: '/explore',
      params: {
        ...(category ? { category } : {}),
        ...(query ? { q: query } : {}),
      },
    });
  }, []);

  const recentRecipes = useMemo(() => recent.map(summaryToRecipe), [recent]);

  const header = (
    <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(320)}>
      <View style={styles.brandRow}>
        <Text style={[styles.wordmark, { color: colors.text }]}>
          {t('home.brand')}
          <Text style={{ color: colors.highlight }}>.</Text>
        </Text>
      </View>
      <View style={styles.searchWrap}>
        <SearchBar
          onPress={() => goToExplore(undefined, undefined)}
          placeholder={t('home.searchPlaceholder')}
        />
      </View>
    </Animated.View>
  );

  if (loading && !data) {
    return (
      <View style={[styles.safe, { paddingTop: insets.top, backgroundColor: colors.bg }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {header}
          <View style={styles.section}>
            <Skeleton height={22} width="42%" style={styles.sectionTitleSkeleton} />
            <View style={styles.heroSkeletonWrap}>
              <Skeleton height={230} borderRadius={radius.lg} />
            </View>
          </View>
          <View style={styles.section}>
            <Skeleton height={22} width="36%" style={styles.sectionTitleSkeleton} />
            <HorizontalCardsSkeleton />
          </View>
          <View style={styles.section}>
            <Skeleton height={22} width="40%" style={styles.sectionTitleSkeleton} />
            <View style={styles.categorySkeletonRow}>
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} width={98} height={112} borderRadius={radius.md} />
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={[styles.safe, { paddingTop: insets.top, backgroundColor: colors.bg }]}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {header}
          <EmptyState
            icon="cloud-offline-outline"
            title={t('errors.loadHome')}
            message={error}
            actionLabel={t('common.tryAgain')}
            onAction={() => {
              void loadHome();
            }}
          />
        </ScrollView>
      </View>
    );
  }

  const featuredMeta = random
    ? [
        categoryLabel(language, random.category),
        random.area,
        formatMinutes(random.timeMinutes, language),
      ]
        .filter(Boolean)
        .join('  ·  ')
    : '';

  return (
    <View style={[styles.safe, { paddingTop: insets.top, backgroundColor: colors.bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        {header}

        {error ? (
          <Pressable
            onPress={() => {
              void loadHome();
            }}
            style={[styles.errorBanner, { backgroundColor: colors.highlightSoft }]}
          >
            <Ionicons name="refresh" size={15} color={colors.highlight} />
            <Text style={[styles.errorBannerText, { color: colors.highlight }]}>
              {t('errors.refreshFailed')}
            </Text>
          </Pressable>
        ) : null}

        {/* Featured recipe */}
        {random ? (
          <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(380)} style={styles.section}>
            <SectionHeader
              title={t('home.featured')}
              subtitle={t('home.featuredSub')}
              actionLabel={t('home.shuffle')}
              actionIcon="shuffle"
              onAction={() => {
                void shuffleRandom();
              }}
            />
            <View style={styles.heroWrap}>
              <Pressable
                onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: random.id } })}
                style={styles.hero}
                accessibilityRole="button"
                accessibilityLabel={t('home.featuredA11y', { name: random.name })}
              >
                <Image
                  source={random.thumb ? { uri: random.thumb } : undefined}
                  style={[styles.heroImage, { backgroundColor: colors.imagePlaceholder }]}
                  contentFit="cover"
                  transition={280}
                  cachePolicy="memory-disk"
                />
                <LinearGradient
                  colors={['rgba(12,16,24,0)', 'rgba(12,16,24,0.55)', 'rgba(12,16,24,0.86)']}
                  locations={[0.3, 0.62, 1]}
                  style={absoluteFill}
                  pointerEvents="none"
                />
                <View style={styles.heroTop}>
                  <View style={[styles.heroChip, { backgroundColor: colors.warm }]}>
                    <Text style={[styles.heroChipText, { color: colors.onWarm }]}>
                      {categoryLabel(language, random.category)}
                    </Text>
                  </View>
                </View>
                <View style={styles.heroBottom}>
                  <View style={styles.heroTextWrap}>
                    <Text style={styles.heroTitle} numberOfLines={2}>
                      {random.name}
                    </Text>
                    <Text style={styles.heroMeta} numberOfLines={1}>
                      {featuredMeta}
                    </Text>
                  </View>
                  <View style={styles.heroArrow}>
                    <Ionicons name="arrow-forward" size={18} color="#1A2733" />
                  </View>
                </View>
              </Pressable>
              <FavoriteButton recipe={random} onImage style={styles.heroFavorite} />
              {randomLoading ? (
                <View style={[styles.heroLoading, { backgroundColor: colors.overlay }]}>
                  <Text style={styles.heroLoadingText}>{t('home.shuffleLoading')}</Text>
                </View>
              ) : null}
            </View>
          </Animated.View>
        ) : null}

        {/* Categories */}
        {data && data.categories.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader
              title={t('home.categories')}
              actionLabel={t('home.categoriesAll')}
              onAction={() => goToExplore()}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryList}
            >
              {data.categories.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  onPress={(c) => goToExplore(c.name)}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Popular: numbered editorial list */}
        {data && data.popular.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader
              title={t('home.popular')}
              actionLabel={t('home.seeAll')}
              onAction={() => goToExplore()}
            />
            <View style={styles.popularList}>
              {data.popular.slice(0, 6).map((recipe, index, list) => (
                <RecipeRow
                  key={recipe.id}
                  recipe={recipe}
                  rank={index + 1}
                  showDivider={index < list.length - 1}
                />
              ))}
            </View>
          </View>
        ) : null}

        {/* Recently viewed */}
        {recentRecipes.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title={t('home.recent')} />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {recentRecipes.map((recipe) => (
                <RecipeTile key={recipe.id} recipe={recipe} width={148} />
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  brandRow: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  wordmark: {
    ...type.display,
    fontSize: 30,
    lineHeight: 36,
  },
  searchWrap: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xxl,
  },
  section: {
    marginBottom: spacing.xxl,
  },
  sectionTitleSkeleton: {
    marginLeft: spacing.xl,
    marginBottom: spacing.md,
  },
  heroSkeletonWrap: {
    paddingHorizontal: spacing.xl,
  },
  categorySkeletonRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  errorBannerText: {
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  heroWrap: {
    marginHorizontal: spacing.xl,
    height: 248,
  },
  hero: {
    flex: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: '#1A2733',
  },
  heroFavorite: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
  },
  heroImage: {
    ...absoluteFill,
  },
  heroTop: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: 64,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  heroChipText: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  heroBottom: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  heroTextWrap: {
    flex: 1,
    gap: 4,
  },
  heroTitle: {
    fontFamily: fonts.serifBold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.2,
    color: '#FFFFFF',
  },
  heroMeta: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 17,
    color: 'rgba(255,255,255,0.88)',
  },
  heroArrow: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  heroLoading: {
    ...absoluteFill,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroLoadingText: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  popularList: {
    paddingHorizontal: spacing.xl,
  },
  categoryList: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
    paddingBottom: spacing.xs,
  },
  horizontalList: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
});
