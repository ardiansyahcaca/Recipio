import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { radius } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { useTranslation } from '@/src/localization';
import type { Recipe } from '@/src/types/recipe';

type Props = {
  recipe: Recipe;
  size?: number;
  /** Light style for use on top of photos. */
  onImage?: boolean;
  style?: StyleProp<ViewStyle>;
};

export const FavoriteButton = React.memo(function FavoriteButton({
  recipe,
  size = 17,
  onImage = false,
  style,
}: Props) {
  const { isFavorite, toggleFavorite, colors } = useApp();
  const { t } = useTranslation();
  const active = isFavorite(recipe.id);
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);

  const onPress = useCallback(() => {
    toggleFavorite(recipe);
    if (Haptics.impactAsync) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    if (!reduceMotion) {
      scale.value = withSequence(
        withTiming(0.82, { duration: 90 }),
        withSpring(1.16, { damping: 11, stiffness: 260 }),
        withSpring(1, { damping: 15, stiffness: 220 })
      );
    }
  }, [recipe, toggleFavorite, reduceMotion, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const buttonSize = size + 15;

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={t(active ? 'recipe.favoriteRemove' : 'recipe.favoriteAdd', {
        name: recipe.name,
      })}
      style={[
        styles.button,
        {
          width: buttonSize,
          height: buttonSize,
          backgroundColor: onImage ? 'rgba(255,255,255,0.94)' : colors.surface,
          borderColor: onImage ? 'rgba(255,255,255,0.5)' : colors.border,
        },
        style,
      ]}
    >
      <Animated.View style={animatedStyle}>
        <Ionicons
          name={active ? 'heart' : 'heart-outline'}
          size={size}
          color={active ? colors.highlight : onImage ? '#1A2733' : colors.textSecondary}
        />
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
