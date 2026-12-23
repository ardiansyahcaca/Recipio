import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, radius, spacing } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { formatMinutes, useTranslation } from '@/src/localization';
import type { Recipe } from '@/src/types/recipe';

type Props = {
  recipe: Recipe;
  width?: number;
};

/** Compact landscape tile for secondary rails such as Recently Viewed. */
export const RecipeTile = React.memo(function RecipeTile({ recipe, width = 148 }: Props) {
  const { colors, isDark } = useApp();
  const { language } = useTranslation();

  const onPress = useCallback(() => {
    router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } });
  }, [recipe.id]);

  const timeLabel = formatMinutes(recipe.timeMinutes, language);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={recipe.name}
      style={({ pressed }) => [{ width }, pressed && { opacity: 0.7 }]}
    >
      <View
        style={[
          styles.imageWrap,
          { backgroundColor: colors.imagePlaceholder },
          isDark && { borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth },
        ]}
      >
        <Image
          source={recipe.thumb ? { uri: recipe.thumb } : undefined}
          style={styles.image}
          contentFit="cover"
          transition={180}
          cachePolicy="memory-disk"
          recyclingKey={`tile-${recipe.id}`}
        />
      </View>
      <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
        {recipe.name}
      </Text>
      <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
        {[timeLabel, recipe.area].filter(Boolean).join(' · ')}
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  imageWrap: {
    width: '100%',
    borderRadius: radius.md,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  image: {
    width: '100%',
    height: 96,
  },
  name: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    lineHeight: 18,
  },
  meta: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 15,
    marginTop: 1,
  },
});
