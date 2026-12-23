import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/src/components/EmptyState';
import { FavoriteButton } from '@/src/components/FavoriteButton';
import { IngredientItem } from '@/src/components/IngredientItem';
import { DetailSkeleton } from '@/src/components/LoadingSkeleton';
import { fonts, radius, spacing, type } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { categoryLabel, formatMinutes, useTranslation } from '@/src/localization';
import { isAbortError, lookupMeal } from '@/src/services/mealdb';
import type { Recipe } from '@/src/types/recipe';

const ICON_ON_PHOTO = '#1A2733';

export default function RecipeDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const { colors, favorites, addRecent, addToShoppingList } = useApp();
  const { t, tc, language, errorText } = useTranslation();
  const insets = useSafeAreaInsets();

  const cached = useMemo(() => favorites.find((r) => r.id === id) ?? null, [favorites, id]);
  const [recipe, setRecipe] = useState<Recipe | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [prepared, setPrepared] = useState<Set<number>>(new Set());
  const [listMessage, setListMessage] = useState<string | null>(null);
  const messageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!id) {
      setError(t('errors.notFound'));
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    if (!cached) setRecipe(null);

    lookupMeal(id, { signal: controller.signal, language })
      .then((meal) => {
        if (controller.signal.aborted) return;
        if (!meal) {
          setError(t('errors.notFound'));
          setRecipe(null);
        } else {
          setRecipe(meal);
          addRecent(meal);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        if (cached) {
          // Keep showing the saved copy when the network request fails.
          setLoading(false);
          return;
        }
        setError(errorText(err));
        setLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, retryKey, language]);

  useEffect(() => {
    setPrepared(new Set());
    setListMessage(null);
  }, [id]);

  useEffect(() => {
    return () => {
      if (messageTimer.current) clearTimeout(messageTimer.current);
    };
  }, []);

  const togglePrepared = useCallback((index: number) => {
    setPrepared((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }, []);

  const showMessage = useCallback((message: string) => {
    setListMessage(message);
    if (messageTimer.current) clearTimeout(messageTimer.current);
    messageTimer.current = setTimeout(() => setListMessage(null), 2600);
  }, []);

  const onShare = useCallback(async () => {
    if (!recipe) return;
    try {
      await Share.share({
        title: recipe.name,
        message: `${t('recipe.shareMessage', { name: recipe.name })}\n${
          recipe.instructions ? `${recipe.instructions.slice(0, 180)}...` : ''
        }\n${recipe.sourceUrl ?? ''}`.trim(),
      });
    } catch {
      // The user dismissed the share sheet or sharing is not available.
    }
  }, [recipe, t]);

  const onOpenYoutube = useCallback(async () => {
    if (!recipe?.youtube) return;
    try {
      await Linking.openURL(recipe.youtube);
    } catch {
      Alert.alert(t('recipe.videoErrorTitle'), t('recipe.videoErrorBody'));
    }
  }, [recipe, t]);

  const onAddAllToList = useCallback(() => {
    if (!recipe) return;
    if (recipe.ingredients.length === 0) {
      showMessage(t('recipe.toastNoIngredients'));
      return;
    }
    const result = addToShoppingList(
      recipe.ingredients.map((ing) => ({
        name: ing.name,
        recipeId: recipe.id,
        recipeName: recipe.name,
      }))
    );
    if (result.added === 0) {
      showMessage(t('recipe.toastAllOnList'));
    } else if (result.skipped > 0) {
      showMessage(t('recipe.toastAddedSome', { added: result.added, skipped: result.skipped }));
    } else {
      showMessage(tc('recipe.toastAdded.one', 'recipe.toastAdded.other', result.added, {
        count: result.added,
      }));
    }
  }, [recipe, addToShoppingList, showMessage, t, tc]);

  const onStartCooking = useCallback(() => {
    if (!recipe) return;
    router.push({ pathname: '/cooking/[id]', params: { id: recipe.id } });
  }, [recipe]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);

  const topBar = (
    <View style={[styles.topBar, { top: insets.top + spacing.sm }]}>
      <Pressable
        onPress={goBack}
        style={styles.circleButton}
        accessibilityRole="button"
        accessibilityLabel={t('recipe.backA11y')}
      >
        <Ionicons name="arrow-back" size={20} color={ICON_ON_PHOTO} />
      </Pressable>
      {recipe ? (
        <View style={styles.topRight}>
          <Pressable
            onPress={() => {
              void onShare();
            }}
            style={styles.circleButton}
            accessibilityRole="button"
            accessibilityLabel={t('recipe.shareA11y')}
          >
            <Ionicons name="share-outline" size={19} color={ICON_ON_PHOTO} />
          </Pressable>
          <FavoriteButton recipe={recipe} onImage size={18} />
        </View>
      ) : null}
    </View>
  );

  if (loading && !recipe) {
    return (
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        <DetailSkeleton />
        {topBar}
      </View>
    );
  }

  if (!recipe) {
    return (
      <View style={[styles.container, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
        <EmptyState
          icon="alert-circle-outline"
          title={t('recipe.notAvailable')}
          message={error ?? t('errors.loadRecipe')}
          actionLabel={t('common.tryAgain')}
          onAction={() => setRetryKey((k) => k + 1)}
        />
        <View style={styles.errorBack}>
          <Pressable
            onPress={goBack}
            style={[styles.secondaryButton, { borderColor: colors.border, backgroundColor: colors.surface }]}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.text }]}>{t('common.goBack')}</Text>
          </Pressable>
        </View>
        {topBar}
      </View>
    );
  }

  const timeLabel = formatMinutes(recipe.timeMinutes, language);
  const metaItems = [
    ...(timeLabel
      ? [{ icon: 'time-outline' as const, label: `${timeLabel} · ${t('common.estimated')}` }]
      : []),
    {
      icon: 'restaurant-outline' as const,
      label: tc('common.ingredientCount.one', 'common.ingredientCount.other', recipe.ingredients.length, {
        count: recipe.ingredients.length,
      }),
    },
    {
      icon: 'list-outline' as const,
      label: tc('common.stepCount.one', 'common.stepCount.other', recipe.steps.length, {
        count: recipe.steps.length,
      }),
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 + insets.bottom }}
      >
        <View style={styles.heroWrap}>
          <Image
            source={recipe.thumb ? { uri: recipe.thumb } : undefined}
            style={[styles.hero, { backgroundColor: colors.imagePlaceholder }]}
            contentFit="cover"
            transition={260}
            cachePolicy="memory-disk"
          />
          <LinearGradient
            colors={['rgba(12,16,24,0.42)', 'rgba(12,16,24,0)']}
            style={styles.heroShade}
            pointerEvents="none"
          />
        </View>

        <Animated.View
          entering={FadeInDown.duration(320)}
          style={[styles.content, { backgroundColor: colors.bg }]}
        >
          <View style={styles.pillRow}>
            <View style={[styles.pill, { backgroundColor: colors.warmSoft }]}>
              <Text style={[styles.pillText, { color: colors.warm }]}>
                {categoryLabel(language, recipe.category)}
              </Text>
            </View>
            {recipe.area ? (
              <View style={[styles.pill, { backgroundColor: colors.surfaceAlt }]}>
                <Ionicons name="globe-outline" size={12} color={colors.textSecondary} />
                <Text style={[styles.pillText, { color: colors.textSecondary }]}>
                  {recipe.area}
                </Text>
              </View>
            ) : null}
          </View>

          <Text style={[styles.title, { color: colors.text }]}>{recipe.name}</Text>

          <View style={styles.metaRow}>
            {metaItems.map((item) => (
              <View key={item.label} style={styles.metaItem}>
                <Ionicons name={item.icon} size={15} color={colors.accent} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>{item.label}</Text>
              </View>
            ))}
          </View>

          {recipe.tags.length > 0 ? (
            <View style={styles.tagRow}>
              {recipe.tags.slice(0, 6).map((tag) => (
                <View key={tag} style={[styles.tag, { borderColor: colors.border }]}>
                  <Text style={[styles.tagText, { color: colors.textSecondary }]}>{tag}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {listMessage ? (
            <Animated.View
              entering={FadeIn.duration(180)}
              style={[styles.toast, { backgroundColor: colors.accentSoft }]}
            >
              <Ionicons name="checkmark-circle" size={16} color={colors.accent} />
              <Text style={[styles.toastText, { color: colors.accent }]}>{listMessage}</Text>
            </Animated.View>
          ) : null}

          {/* Ingredients */}
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <View style={styles.sectionHeadText}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {t('recipe.ingredients')}
                </Text>
                <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
                  {t('recipe.preparedCount', {
                    done: prepared.size,
                    total: recipe.ingredients.length,
                  })}
                </Text>
              </View>
              <Pressable
                onPress={onAddAllToList}
                style={({ pressed }) => [
                  styles.addAllButton,
                  { backgroundColor: colors.accentSoft, opacity: pressed ? 0.75 : 1 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={t('recipe.addToListA11y')}
              >
                <Ionicons name="bag-add-outline" size={15} color={colors.accent} />
                <Text style={[styles.addAllText, { color: colors.accent }]}>
                  {t('recipe.addToList')}
                </Text>
              </Pressable>
            </View>

            {recipe.ingredients.length > 0 ? (
              <View>
                {recipe.ingredients.map((ingredient, index) => (
                  <IngredientItem
                    key={`${ingredient.name}-${index}`}
                    ingredient={ingredient}
                    checked={prepared.has(index)}
                    onToggle={() => togglePrepared(index)}
                  />
                ))}
              </View>
            ) : (
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t('recipe.noIngredients')}
              </Text>
            )}
          </View>

          {/* Instructions */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('recipe.instructions')}
            </Text>
            {recipe.steps.length > 0 ? (
              <View style={styles.steps}>
                {recipe.steps.map((step, index) => (
                  <View
                    key={index}
                    style={[
                      styles.stepRow,
                      index < recipe.steps.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.stepNumber, { color: colors.accent }]}>{index + 1}</Text>
                    <Text style={[styles.stepText, { color: colors.text }]}>{step}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t('recipe.noSteps')}
              </Text>
            )}
          </View>

          {/* Links */}
          {recipe.youtube || recipe.sourceUrl ? (
            <View style={styles.linkRow}>
              {recipe.youtube ? (
                <Pressable
                  onPress={() => {
                    void onOpenYoutube();
                  }}
                  style={({ pressed }) => [
                    styles.linkButton,
                    { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
                  ]}
                  accessibilityRole="link"
                  accessibilityLabel={t('recipe.videoA11y')}
                >
                  <Ionicons name="logo-youtube" size={18} color={colors.highlight} />
                  <Text style={[styles.linkText, { color: colors.text }]}>
                    {t('recipe.watchVideo')}
                  </Text>
                </Pressable>
              ) : null}
              {recipe.sourceUrl ? (
                <Pressable
                  onPress={() => {
                    if (recipe.sourceUrl) void Linking.openURL(recipe.sourceUrl).catch(() => {});
                  }}
                  style={({ pressed }) => [
                    styles.linkButton,
                    { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
                  ]}
                  accessibilityRole="link"
                  accessibilityLabel={t('recipe.sourceA11y')}
                >
                  <Ionicons name="open-outline" size={17} color={colors.accent} />
                  <Text style={[styles.linkText, { color: colors.text }]}>{t('recipe.source')}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </Animated.View>
      </ScrollView>

      {topBar}

      {/* Sticky start cooking bar */}
      <View
        style={[
          styles.bottomBar,
          {
            paddingBottom: Math.max(insets.bottom, spacing.md),
            backgroundColor: colors.bg,
            borderColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={onStartCooking}
          disabled={recipe.steps.length === 0}
          style={({ pressed }) => [
            styles.startButton,
            {
              backgroundColor: recipe.steps.length === 0 ? colors.textTertiary : colors.accent,
              opacity: pressed ? 0.88 : 1,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('recipe.startCooking')}
        >
          <Ionicons name="flame-outline" size={19} color={colors.onAccent} />
          <Text style={[styles.startButtonText, { color: colors.onAccent }]}>
            {t('recipe.startCooking')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  heroWrap: {
    height: 300,
  },
  hero: {
    width: '100%',
    height: '100%',
  },
  heroShade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 130,
  },
  topBar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topRight: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  circleButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    marginTop: -22,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  pillText: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    lineHeight: 15,
  },
  title: {
    ...type.h1,
    marginBottom: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    rowGap: spacing.sm,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tagText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  toastText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
  },
  section: {
    marginTop: spacing.xxl,
    gap: spacing.sm,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  sectionHeadText: {
    flex: 1,
    gap: 1,
  },
  sectionTitle: {
    ...type.h2,
  },
  sectionSub: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    marginTop: 1,
  },
  addAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    height: 34,
    borderRadius: radius.sm,
  },
  addAllText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
  },
  emptyText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  steps: {
    marginTop: spacing.xs,
  },
  stepRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: 14,
  },
  stepNumber: {
    width: 22,
    fontFamily: fonts.bold,
    fontSize: 14,
    lineHeight: 23,
    fontVariant: ['tabular-nums'],
  },
  stepText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 23,
  },
  linkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xxl,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    height: 44,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  linkText: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 52,
    borderRadius: radius.md,
  },
  startButtonText: {
    ...type.button,
    fontSize: 15.5,
  },
  errorBack: {
    alignItems: 'center',
    paddingBottom: spacing.xxl,
  },
  secondaryButton: {
    paddingHorizontal: spacing.xl,
    height: 46,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
});
