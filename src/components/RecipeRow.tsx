import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, radius, spacing } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { categoryLabel, formatMinutes, useTranslation } from '@/src/localization';
import type { Recipe } from '@/src/types/recipe';

type Props = {
  recipe: Recipe;
  /** Rank shown in front of the row. Omit for unranked lists. */
  rank?: number;
  showDivider?: boolean;
};

/** Numbered editorial row used for ranked lists such as Popular Recipes. */
export const RecipeRow = React.memo(function RecipeRow({ recipe, rank, showDivider = true }: Props) {
  const { colors } = useApp();
  const { language } = useTranslation();

  const onPress = useCallback(() => {
    router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } });
  }, [recipe.id]);

  const timeLabel = formatMinutes(recipe.timeMinutes, language);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${recipe.name}, ${categoryLabel(language, recipe.category)}`}
      style={({ pressed }) => [
        styles.row,
        showDivider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
        pressed && { opacity: 0.65 },
      ]}
    >
      {rank !== undefined ? (
        <Text style={[styles.rank, { color: colors.textTertiary }]}>
          {String(rank).padStart(2, '0')}
        </Text>
      ) : null}
      <Image
        source={recipe.thumb ? { uri: recipe.thumb } : undefined}
        style={[styles.thumb, { backgroundColor: colors.imagePlaceholder }]}
        contentFit="cover"
        transition={180}
        cachePolicy="memory-disk"
        recyclingKey={recipe.id}
      />
      <View style={styles.text}>
        <View style={styles.tagRow}>
          <Text style={[styles.category, { color: colors.warm }]} numberOfLines={1}>
            {categoryLabel(language, recipe.category)}
          </Text>
          {recipe.area ? (
            <Text style={[styles.area, { color: colors.textSecondary }]} numberOfLines={1}>
              {recipe.area}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
          {recipe.name}
        </Text>
        {timeLabel ? (
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={12} color={colors.textSecondary} />
            <Text style={[styles.meta, { color: colors.textSecondary }]}>{timeLabel}</Text>
          </View>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  rank: {
    width: 22,
    fontFamily: fonts.bold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  thumb: {
    width: 68,
    height: 68,
    borderRadius: radius.sm,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  category: {
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    flexShrink: 1,
  },
  area: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 14,
  },
  name: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  meta: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
  },
});
