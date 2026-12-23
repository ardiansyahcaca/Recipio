import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { FavoriteButton } from '@/src/components/FavoriteButton';
import { fonts, radius, spacing } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { categoryLabel, formatMinutes, useTranslation } from '@/src/localization';
import type { Recipe } from '@/src/types/recipe';

type Props = {
  recipe: Recipe;
  width?: number;
  /** Index used to stagger entrance animations. */
  index?: number;
  style?: StyleProp<ViewStyle>;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Editorial grid card: square photo, text directly on the background. */
export const RecipeCard = React.memo(function RecipeCard({ recipe, width, index = 0, style }: Props) {
  const { colors } = useApp();
  const { language } = useTranslation();
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);

  const onPress = useCallback(() => {
    router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } });
  }, [recipe.id]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.03 }],
  }));

  const timeLabel = formatMinutes(recipe.timeMinutes, language);

  return (
    <Animated.View
      entering={
        reduceMotion
          ? undefined
          : FadeInDown.delay(Math.min(index, 6) * 45).duration(300).springify().damping(18)
      }
      style={[width ? { width } : styles.flexItem, style]}
    >
      <View>
        <AnimatedPressable
          onPress={onPress}
          onPressIn={() => {
            pressed.value = withTiming(1, { duration: 120 });
          }}
          onPressOut={() => {
            pressed.value = withTiming(0, { duration: 160 });
          }}
          accessibilityRole="button"
          accessibilityLabel={`${recipe.name}, ${categoryLabel(language, recipe.category)}`}
          style={animatedStyle}
        >
          <View style={[styles.imageWrap, { backgroundColor: colors.imagePlaceholder }]}>
            <Image
              source={recipe.thumb ? { uri: recipe.thumb } : undefined}
              style={styles.image}
              contentFit="cover"
              transition={200}
              cachePolicy="memory-disk"
              recyclingKey={recipe.id}
            />
          </View>

          <View style={styles.body}>
            <Text style={[styles.category, { color: colors.warm }]} numberOfLines={1}>
              {categoryLabel(language, recipe.category)}
            </Text>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
              {recipe.name}
            </Text>
            <View style={styles.metaRow}>
              {timeLabel ? (
                <>
                  <Ionicons name="time-outline" size={12} color={colors.textSecondary} />
                  <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
                    {timeLabel}
                  </Text>
                </>
              ) : null}
              {recipe.area ? (
                <>
                  {timeLabel ? <View style={[styles.dot, { backgroundColor: colors.textTertiary }]} /> : null}
                  <Text
                    style={[styles.meta, styles.area, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {recipe.area}
                  </Text>
                </>
              ) : null}
            </View>
          </View>
        </AnimatedPressable>
        <FavoriteButton recipe={recipe} onImage size={16} style={styles.favorite} />
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  flexItem: {
    flex: 1,
  },
  imageWrap: {
    position: 'relative',
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    aspectRatio: 1,
  },
  favorite: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  body: {
    paddingTop: 10,
    gap: 3,
  },
  category: {
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  name: {
    fontFamily: fonts.bold,
    fontSize: 14.5,
    lineHeight: 19,
    letterSpacing: -0.1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4,
  },
  meta: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 15,
  },
  area: {
    flexShrink: 1,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    marginHorizontal: 2,
  },
});
