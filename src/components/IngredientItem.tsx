import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { fonts, spacing } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import type { Ingredient } from '@/src/types/recipe';

type Props = {
  ingredient: Ingredient;
  checked: boolean;
  onToggle: () => void;
  /** Extra description text shown after the ingredient name. */
  trailing?: string;
};

const AnimatedView = Animated.createAnimatedComponent(View);

export const IngredientItem = React.memo(function IngredientItem({
  ingredient,
  checked,
  onToggle,
  trailing,
}: Props) {
  const { colors } = useApp();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);

  const onPress = () => {
    if (!reduceMotion) {
      scale.value = withSequence(
        withTiming(0.86, { duration: 80 }),
        withSpring(1.1, { damping: 11, stiffness: 300 }),
        withSpring(1, { damping: 15, stiffness: 220 })
      );
    }
    onToggle();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const label = ingredient.measure ? `${ingredient.measure} ${ingredient.name}` : ingredient.name;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      style={[styles.row, { borderBottomColor: colors.border }]}
    >
      <AnimatedView
        style={[
          styles.checkbox,
          {
            borderColor: checked ? colors.accent : colors.border,
            backgroundColor: checked ? colors.accent : 'transparent',
          },
          animatedStyle,
        ]}
      >
        {checked ? <Ionicons name="checkmark" size={14} color={colors.onAccent} /> : null}
      </AnimatedView>

      <View style={styles.textWrap}>
        <Text
          style={[
            styles.name,
            { color: checked ? colors.textTertiary : colors.text },
            checked && styles.checked,
          ]}
        >
          {ingredient.name}
        </Text>
        {ingredient.measure || trailing ? (
          <Text style={[styles.measure, { color: colors.textSecondary }]}>
            {[ingredient.measure, trailing].filter(Boolean).join(' · ')}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 1,
  },
  name: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 20,
  },
  checked: {
    textDecorationLine: 'line-through',
  },
  measure: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 17,
  },
});
