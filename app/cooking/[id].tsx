import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  ZoomIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/src/components/EmptyState';
import { fonts, radius, spacing, type } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { categoryLabel, formatMinutes, useTranslation } from '@/src/localization';
import { isAbortError, lookupMeal } from '@/src/services/mealdb';
import type { Recipe } from '@/src/types/recipe';

const TIMER_PRESETS = [1, 5, 10, 15];

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function CookingModeScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const { colors, favorites, recordCooking } = useApp();
  const { t, language, errorText } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const cached = useMemo(() => favorites.find((r) => r.id === id) ?? null, [favorites, id]);
  const [recipe, setRecipe] = useState<Recipe | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [finished, setFinished] = useState(false);
  const [showFull, setShowFull] = useState(false);
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const startedAt = useRef(0);
  const recorded = useRef(false);

  useEffect(() => {
    startedAt.current = Date.now();
  }, [id]);

  // Timer state
  const [timerTotal, setTimerTotal] = useState(300);
  const [timerLeft, setTimerLeft] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerEndAt = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const steps = useMemo(() => {
    if (!recipe) return [];
    if (recipe.steps.length > 0) return recipe.steps;
    return recipe.instructions ? [recipe.instructions] : [];
  }, [recipe]);

  // Load recipe details.
  useEffect(() => {
    if (!id) {
      setError(t('errors.notFound'));
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    lookupMeal(id, { signal: controller.signal, language })
      .then((meal) => {
        if (controller.signal.aborted) return;
        if (!meal) {
          setError(t('errors.notFound'));
        } else {
          setRecipe(meal);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        if (cached) {
          setLoading(false);
          return;
        }
        setError(errorText(err));
        setLoading(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, retryKey, language]);

  // Animated progress bar.
  const progress = useSharedValue(0);
  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  useEffect(() => {
    const total = Math.max(steps.length, 1);
    const target = finished ? 1 : (stepIndex + 1) / total;
    if (reduceMotion) {
      progress.value = target;
    } else {
      progress.value = withTiming(target, { duration: 380, easing: Easing.out(Easing.cubic) });
    }
  }, [stepIndex, steps.length, finished, progress, reduceMotion]);

  // Finish animation pulse (used on the check badge).
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (finished && !reduceMotion) {
      pulse.value = withRepeat(
        withSequence(withTiming(1.06, { duration: 800 }), withTiming(1, { duration: 800 })),
        -1,
        true
      );
    }
  }, [finished, pulse, reduceMotion]);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  const stopTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const tick = useCallback(() => {
    if (timerEndAt.current === null) return;
    const remaining = Math.max(0, Math.ceil((timerEndAt.current - Date.now()) / 1000));
    setTimerLeft(remaining);
    if (remaining <= 0) {
      stopTimer();
      timerEndAt.current = null;
      setTimerRunning(false);
      if (Haptics.notificationAsync) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    }
  }, [stopTimer]);

  const startTimer = useCallback(() => {
    if (timerLeft <= 0) return;
    stopTimer();
    timerEndAt.current = Date.now() + timerLeft * 1000;
    setTimerRunning(true);
    intervalRef.current = setInterval(tick, 250);
  }, [timerLeft, stopTimer, tick]);

  const pauseTimer = useCallback(() => {
    if (timerEndAt.current !== null) {
      const remaining = Math.max(0, Math.ceil((timerEndAt.current - Date.now()) / 1000));
      setTimerLeft(remaining);
    }
    timerEndAt.current = null;
    stopTimer();
    setTimerRunning(false);
  }, [stopTimer]);

  const resetTimer = useCallback(() => {
    stopTimer();
    timerEndAt.current = null;
    setTimerRunning(false);
    setTimerLeft(timerTotal);
  }, [stopTimer, timerTotal]);

  const choosePreset = useCallback(
    (seconds: number) => {
      stopTimer();
      timerEndAt.current = null;
      setTimerRunning(false);
      setTimerTotal(seconds);
      setTimerLeft(seconds);
    },
    [stopTimer]
  );

  // Cleanup on leave.
  useEffect(() => {
    return () => stopTimer();
  }, [stopTimer]);

  // Pause the timer when the cooking screen finishes.
  useEffect(() => {
    if (finished && timerRunning) {
      pauseTimer();
    }
  }, [finished, timerRunning, pauseTimer]);

  const goNext = useCallback(() => {
    if (stepIndex < steps.length - 1) {
      setDirection(1);
      setStepIndex((i) => i + 1);
    } else {
      setFinished(true);
    }
  }, [stepIndex, steps.length]);

  const goPrev = useCallback(() => {
    if (stepIndex > 0) {
      setDirection(-1);
      setStepIndex((i) => i - 1);
    }
  }, [stepIndex]);

  // Record a completed cooking session once per finish.
  useEffect(() => {
    if (finished && recipe && !recorded.current) {
      recorded.current = true;
      const minutes = Math.max(1, Math.round((Date.now() - startedAt.current) / 60000));
      setElapsedMinutes(minutes);
      recordCooking(recipe);
      if (Haptics.notificationAsync) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    }
  }, [finished, recipe, recordCooking]);

  const cookAgain = useCallback(() => {
    stopTimer();
    timerEndAt.current = null;
    setTimerRunning(false);
    setTimerLeft(timerTotal);
    setDirection(-1);
    setStepIndex(0);
    setFinished(false);
    recorded.current = false;
    startedAt.current = Date.now();
  }, [stopTimer, timerTotal]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);

  if (loading && !recipe) {
    return (
      <View style={[styles.screen, styles.center, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
        <Animated.View entering={FadeIn.duration(300)} style={styles.loadingWrap}>
          <Ionicons name="flame-outline" size={30} color={colors.accent} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            {t('cooking.loading')}
          </Text>
        </Animated.View>
      </View>
    );
  }

  if (!recipe || error) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
        <EmptyState
          icon="alert-circle-outline"
          title={t('errors.cookingUnavailable')}
          message={error ?? t('errors.loadCooking')}
          actionLabel={t('common.tryAgain')}
          onAction={() => setRetryKey((k) => k + 1)}
        />
        <Pressable
          onPress={goBack}
          style={[styles.secondaryButton, { borderColor: colors.border, backgroundColor: colors.surface }]}
        >
          <Text style={[styles.secondaryButtonText, { color: colors.text }]}>{t('common.goBack')}</Text>
        </Pressable>
      </View>
    );
  }

  if (steps.length === 0) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
        <EmptyState
          icon="document-text-outline"
          title={t('cooking.noInstructionsTitle')}
          message={t('cooking.noInstructionsMessage')}
          actionLabel={t('cooking.backToRecipe')}
          onAction={goBack}
        />
      </View>
    );
  }

  const progressValue = finished ? 1 : (stepIndex + 1) / steps.length;
  const currentStep = steps[stepIndex];
  const sheetMeta = [
    categoryLabel(language, recipe.category),
    recipe.area,
    formatMinutes(recipe.timeMinutes, language),
  ]
    .filter(Boolean)
    .join('  ·  ');
  const timerLabel = timerRunning
    ? t('cooking.pause')
    : timerLeft <= 0
      ? t('cooking.done')
      : timerLeft < timerTotal
        ? t('cooking.resume')
        : t('cooking.start');

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={goBack}
            style={[styles.circleButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
            accessibilityRole="button"
            accessibilityLabel={t('cooking.closeA11y')}
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </Pressable>
          <View style={styles.headerText}>
            <Text style={[styles.eyebrow, { color: colors.warm }]}>{t('cooking.eyebrow')}</Text>
            <Text style={[styles.recipeName, { color: colors.text }]} numberOfLines={1}>
              {recipe.name}
            </Text>
          </View>
          <Pressable
            onPress={() => setShowFull(true)}
            style={[styles.circleButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
            accessibilityRole="button"
            accessibilityLabel={t('cooking.fullA11y')}
          >
            <Ionicons name="document-text-outline" size={18} color={colors.text} />
          </Pressable>
        </View>

        {/* Progress */}
        <View style={styles.progressWrap}>
          <View style={[styles.progressTrack, { backgroundColor: colors.surfaceAlt }]}>
            <Animated.View style={[styles.progressFill, { backgroundColor: colors.accent }, progressStyle]} />
          </View>
          <View style={styles.progressLabels}>
            <Text style={[styles.progressText, { color: colors.textSecondary }]}>
              {finished
                ? t('cooking.progressDone')
                : t('cooking.progressStep', { step: stepIndex + 1, total: steps.length })}
            </Text>
            <Text style={[styles.progressText, { color: colors.textTertiary }]}>
              {Math.round(progressValue * 100)}%
            </Text>
          </View>
        </View>
      </View>

      {finished ? (
        <ScrollView
          contentContainerStyle={[styles.finishContent, { paddingBottom: insets.bottom + spacing.xl }]}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={ZoomIn.duration(380)} style={styles.finishBadgeWrap}>
            <Animated.View style={[styles.finishBadge, { backgroundColor: colors.accentSoft }, pulseStyle]}>
              <Ionicons name="checkmark" size={44} color={colors.accent} />
            </Animated.View>
          </Animated.View>
          <Animated.Text
            entering={FadeInDown.delay(120).duration(380)}
            style={[styles.finishTitle, { color: colors.text }]}
          >
            {t('cooking.finishTitle')}
          </Animated.Text>
          <Animated.Text
            entering={FadeInDown.delay(180).duration(380)}
            style={[styles.finishMessage, { color: colors.textSecondary }]}
          >
            {t('cooking.finishMessage', { name: recipe.name })}
          </Animated.Text>

          <Animated.View
            entering={FadeInDown.delay(240).duration(380)}
            style={[styles.statsRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>{steps.length}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {t('cooking.stepsDone')}
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {elapsedMinutes || 1} {t('common.min')}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {t('cooking.timeSpent')}
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {recipe.ingredients.length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {t('cooking.ingredients')}
              </Text>
            </View>
          </Animated.View>

          <Pressable
            onPress={goBack}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: colors.accent, opacity: pressed ? 0.88 : 1 },
            ]}
            accessibilityRole="button"
          >
            <Text style={[styles.primaryButtonText, { color: colors.onAccent }]}>
              {t('cooking.backToRecipe')}
            </Text>
          </Pressable>
          <Pressable
            onPress={cookAgain}
            style={({ pressed }) => [
              styles.secondaryWideButton,
              {
                borderColor: colors.border,
                backgroundColor: colors.surface,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            <Ionicons name="refresh" size={17} color={colors.text} />
            <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
              {t('cooking.cookAgain')}
            </Text>
          </Pressable>
        </ScrollView>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={styles.stepScroll}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View
              key={stepIndex}
              entering={
                reduceMotion
                  ? undefined
                  : direction === 1
                    ? SlideInRight.duration(300).easing(Easing.out(Easing.cubic))
                    : SlideInLeft.duration(300).easing(Easing.out(Easing.cubic))
              }
              style={[
                styles.stepCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  width: Math.min(width - spacing.xl * 2, 560),
                },
              ]}
            >
              <View style={[styles.stepBadge, { backgroundColor: colors.accentSoft }]}>
                <Text style={[styles.stepBadgeText, { color: colors.accent }]}>
                  {t('cooking.stepBadge', { step: stepIndex + 1 })}
                </Text>
              </View>
              <Text style={[styles.stepText, { color: colors.text }]}>{currentStep}</Text>
            </Animated.View>

            {/* Timer card */}
            <View
              style={[
                styles.timerCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  width: Math.min(width - spacing.xl * 2, 560),
                },
              ]}
            >
              <View style={styles.timerTop}>
                <View style={styles.timerLabelWrap}>
                  <Ionicons name="timer-outline" size={17} color={colors.accent} />
                  <Text style={[styles.timerLabel, { color: colors.textSecondary }]}>
                    {t('cooking.timerLabel')}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.timerClock,
                    { color: timerLeft <= 10 && timerTotal !== timerLeft ? colors.highlight : colors.text },
                  ]}
                >
                  {formatClock(timerLeft)}
                </Text>
              </View>

              <View style={styles.presetRow}>
                {TIMER_PRESETS.map((minutes) => {
                  const seconds = minutes * 60;
                  const active = timerTotal === seconds;
                  return (
                    <Pressable
                      key={seconds}
                      onPress={() => choosePreset(seconds)}
                      style={[
                        styles.preset,
                        {
                          backgroundColor: active ? colors.accentSoft : colors.surfaceAlt,
                          borderColor: active ? colors.accent : 'transparent',
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          { color: active ? colors.accent : colors.textSecondary },
                        ]}
                      >
                        {t('cooking.preset', { n: minutes })}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.timerControls}>
                <Pressable
                  onPress={timerRunning ? pauseTimer : startTimer}
                  disabled={timerLeft <= 0 && !timerRunning}
                  style={({ pressed }) => [
                    styles.timerPrimary,
                    {
                      backgroundColor: colors.accent,
                      opacity: pressed ? 0.85 : timerLeft <= 0 ? 0.5 : 1,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={t(timerRunning ? 'cooking.pauseA11y' : 'cooking.startA11y')}
                >
                  <Ionicons name={timerRunning ? 'pause' : 'play'} size={16} color={colors.onAccent} />
                  <Text style={[styles.timerPrimaryText, { color: colors.onAccent }]}>{timerLabel}</Text>
                </Pressable>
                <Pressable
                  onPress={resetTimer}
                  style={({ pressed }) => [
                    styles.timerSecondary,
                    { backgroundColor: colors.surfaceAlt, opacity: pressed ? 0.8 : 1 },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={t('cooking.resetA11y')}
                >
                  <Ionicons name="refresh" size={16} color={colors.textSecondary} />
                  <Text style={[styles.timerSecondaryText, { color: colors.textSecondary }]}>
                    {t('cooking.reset')}
                  </Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>

          {/* Bottom navigation */}
          <View
            style={[
              styles.navBar,
              {
                paddingBottom: Math.max(insets.bottom, spacing.md),
                backgroundColor: colors.bg,
                borderColor: colors.border,
              },
            ]}
          >
            <Pressable
              onPress={goPrev}
              disabled={stepIndex === 0}
              style={({ pressed }) => [
                styles.navButton,
                styles.navSecondary,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: stepIndex === 0 ? 0.4 : pressed ? 0.8 : 1,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('cooking.prevA11y')}
            >
              <Ionicons name="arrow-back" size={18} color={colors.text} />
              <Text style={[styles.navSecondaryText, { color: colors.text }]}>
                {t('cooking.previous')}
              </Text>
            </Pressable>
            <Pressable
              onPress={goNext}
              style={({ pressed }) => [
                styles.navButton,
                styles.navPrimary,
                { backgroundColor: colors.accent, opacity: pressed ? 0.88 : 1 },
              ]}
              accessibilityRole="button"
              accessibilityLabel={t(stepIndex === steps.length - 1 ? 'cooking.finishA11y' : 'cooking.nextA11y')}
            >
              <Text style={[styles.navPrimaryText, { color: colors.onAccent }]}>
                {stepIndex === steps.length - 1 ? t('cooking.finish') : t('cooking.next')}
              </Text>
              <Ionicons
                name={stepIndex === steps.length - 1 ? 'checkmark' : 'arrow-forward'}
                size={18}
                color={colors.onAccent}
              />
            </Pressable>
          </View>
        </>
      )}

      {/* Full recipe reference sheet */}
      <Modal
        visible={showFull}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFull(false)}
        statusBarTranslucent
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowFull(false)}
            accessibilityLabel={t('cooking.fullA11y')}
          />
          <Animated.View
            entering={reduceMotion ? undefined : SlideInDown.duration(300)}
            style={[
              styles.sheet,
              { backgroundColor: colors.bg, paddingBottom: Math.max(insets.bottom, spacing.lg) },
            ]}
          >
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleWrap}>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>{recipe.name}</Text>
                <Text style={[styles.sheetSub, { color: colors.textSecondary }]}>{sheetMeta}</Text>
              </View>
              <Pressable
                onPress={() => setShowFull(false)}
                style={[styles.circleButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                accessibilityRole="button"
                accessibilityLabel={t('cooking.closeA11y')}
              >
                <Ionicons name="close" size={20} color={colors.text} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetContent}>
              <Text style={[styles.sheetSectionTitle, { color: colors.text }]}>
                {t('cooking.sheetIngredients')}
              </Text>
              {recipe.ingredients.map((ing, index) => (
                <Text key={`${ing.name}-${index}`} style={[styles.sheetLine, { color: colors.textSecondary }]}>
                  •  {ing.measure ? `${ing.measure} ` : ''}
                  {ing.name}
                </Text>
              ))}
              <Text style={[styles.sheetSectionTitle, styles.sheetGap, { color: colors.text }]}>
                {t('cooking.sheetInstructions')}
              </Text>
              <Text style={[styles.sheetBody, { color: colors.textSecondary }]}>
                {steps.join('\n\n')}
              </Text>
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingWrap: {
    alignItems: 'center',
    gap: spacing.md,
  },
  loadingText: {
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  circleButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  headerText: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  eyebrow: {
    ...type.label,
    fontSize: 10,
  },
  recipeName: {
    fontFamily: fonts.semibold,
    fontSize: 14.5,
    lineHeight: 19,
  },
  progressWrap: {
    marginTop: spacing.lg,
    gap: 6,
  },
  progressTrack: {
    height: 5,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressText: {
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  stepScroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    gap: spacing.lg,
  },
  stepCard: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.xxl,
    gap: spacing.lg,
    minHeight: 210,
    justifyContent: 'center',
  },
  stepBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.xs,
  },
  stepBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  stepText: {
    fontFamily: fonts.serif,
    fontSize: 21,
    lineHeight: 32,
    letterSpacing: -0.1,
  },
  timerCard: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.md,
  },
  timerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timerLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerLabel: {
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  timerClock: {
    fontFamily: fonts.bold,
    fontSize: 23,
    letterSpacing: 0.3,
    fontVariant: ['tabular-nums'],
  },
  presetRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  preset: {
    flex: 1,
    height: 34,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  presetText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  timerControls: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  timerPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: radius.sm,
  },
  timerPrimaryText: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
  },
  timerSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: spacing.lg,
    height: 42,
    borderRadius: radius.sm,
  },
  timerSecondaryText: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
  },
  navBar: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  navButton: {
    height: 52,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  navSecondary: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
  },
  navPrimary: {
    flex: 1.4,
  },
  navPrimaryText: {
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  navSecondaryText: {
    fontFamily: fonts.semibold,
    fontSize: 14.5,
  },
  finishContent: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
    gap: spacing.md,
  },
  finishBadgeWrap: {
    marginBottom: spacing.sm,
  },
  finishBadge: {
    width: 100,
    height: 100,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishTitle: {
    ...type.h1,
    fontSize: 26,
    textAlign: 'center',
  },
  finishMessage: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.lg,
    marginBottom: spacing.md,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
  statValue: {
    fontFamily: fonts.bold,
    fontSize: 19,
    letterSpacing: -0.3,
  },
  statLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
  },
  primaryButton: {
    alignSelf: 'stretch',
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    ...type.button,
    fontSize: 15.5,
  },
  secondaryButton: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 48,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginHorizontal: spacing.xl,
  },
  secondaryWideButton: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 50,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  secondaryButtonText: {
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '82%',
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radius.full,
    marginBottom: spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  sheetTitleWrap: {
    flex: 1,
    gap: 2,
  },
  sheetTitle: {
    ...type.h2,
  },
  sheetSub: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
  },
  sheetContent: {
    paddingBottom: spacing.xl,
  },
  sheetSectionTitle: {
    ...type.h3,
    marginBottom: spacing.sm,
  },
  sheetGap: {
    marginTop: spacing.lg,
  },
  sheetLine: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 24,
  },
  sheetBody: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 23,
  },
});
