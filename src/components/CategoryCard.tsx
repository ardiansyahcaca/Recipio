import { Image } from 'expo-image';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { fonts, radius, spacing } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { categoryLabel, useTranslation } from '@/src/localization';
import type { Category } from '@/src/types/recipe';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type CardProps = {
  category: Category;
  onPress: (category: Category) => void;
};

/** Portrait category tile used on the Home screen. */
export const CategoryCard = React.memo(function CategoryCard({ category, onPress }: CardProps) {
  const { colors } = useApp();
  const { t, language } = useTranslation();
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.035 }],
  }));

  const label = categoryLabel(language, category.name);

  return (
    <AnimatedPressable
      onPress={() => onPress(category)}
      onPressIn={() => {
        pressed.value = withTiming(1, { duration: 110 });
      }}
      onPressOut={() => {
        pressed.value = withTiming(0, { duration: 150 });
      }}
      accessibilityRole="button"
      accessibilityLabel={t('home.openCategoryA11y', { name: label })}
      style={[styles.tile, animatedStyle]}
    >
      <View style={[styles.thumbWrap, { backgroundColor: colors.imagePlaceholder }]}>
        {category.thumb ? (
          <Image
            source={{ uri: category.thumb }}
            style={styles.thumb}
            contentFit="cover"
            transition={180}
            cachePolicy="memory-disk"
          />
        ) : (
          <View style={[styles.thumbFallback, { backgroundColor: colors.warmSoft }]} />
        )}
      </View>
      <Text style={[styles.label, { color: colors.text }]} numberOfLines={2}>
        {label}
      </Text>
    </AnimatedPressable>
  );
});

type ChipProps = {
  label: string;
  active?: boolean;
  onPress: () => void;
};

/** Filter chip used on the Explore screen. */
export const CategoryChip = React.memo(function CategoryChip({ label, active = false, onPress }: ChipProps) {
  const { colors } = useApp();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[
        styles.chip,
        {
          backgroundColor: active ? colors.accent : colors.surface,
          borderColor: active ? colors.accent : colors.border,
        },
      ]}
    >
      <Text style={[styles.chipLabel, { color: active ? colors.onAccent : colors.textSecondary }]}>
        {label}
      </Text>
    </Pressable>
  );
});

export function CategoryChipRow({
  categories,
  selected,
  onSelect,
  includeAll = true,
}: {
  categories: Category[];
  selected: string | null;
  onSelect: (category: string | null) => void;
  includeAll?: boolean;
}) {
  const { t, language } = useTranslation();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipRow}
    >
      {includeAll ? (
        <CategoryChip label={t('home.categoriesAll')} active={selected === null} onPress={() => onSelect(null)} />
      ) : null}
      {categories.map((category) => (
        <CategoryChip
          key={category.id}
          label={categoryLabel(language, category.name)}
          active={selected === category.name}
          onPress={() => onSelect(selected === category.name ? null : category.name)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: 98,
    gap: spacing.sm,
  },
  thumbWrap: {
    width: 98,
    height: 112,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    flex: 1,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    lineHeight: 16,
  },
  chipRow: {
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    height: 34,
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipLabel: {
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
});
