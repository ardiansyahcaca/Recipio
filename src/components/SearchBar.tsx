import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { fonts, radius, spacing } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { useTranslation } from '@/src/localization';

type Props = {
  value?: string;
  onChangeText?: (text: string) => void;
  onSubmit?: (text: string) => void;
  onClear?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  /** If set, the bar acts as a button that opens a search screen. */
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

const AnimatedView = Animated.createAnimatedComponent(View);

export function SearchBar({
  value = '',
  onChangeText,
  onSubmit,
  onClear,
  placeholder = 'Cari resep…',
  autoFocus,
  onPress,
  style,
}: Props) {
  const { colors } = useApp();
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const focusAnim = useSharedValue(0);

  const handleFocus = useCallback(() => {
    setFocused(true);
    focusAnim.value = withTiming(1, { duration: 180 });
  }, [focusAnim]);

  const handleBlur = useCallback(() => {
    setFocused(false);
    focusAnim.value = withTiming(0, { duration: 180 });
  }, [focusAnim]);

  const animatedStyle = useAnimatedStyle(() => {
    if (reduceMotion) {
      return { borderColor: focused ? colors.accent : colors.border };
    }
    return {
      borderColor: interpolateColor(focusAnim.value, [0, 1], [colors.border, colors.accent]),
    };
  });

  const clear = useCallback(() => {
    onChangeText?.('');
    onClear?.();
    inputRef.current?.focus();
  }, [onChangeText, onClear]);

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        style={[
          styles.container,
          { backgroundColor: colors.surface, borderColor: colors.border },
          style,
        ]}
      >
        <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
        <Text style={[styles.placeholder, { color: colors.textSecondary }]} numberOfLines={1}>
          {placeholder}
        </Text>
      </Pressable>
    );
  }

  return (
    <AnimatedView
      style={[
        styles.container,
        { backgroundColor: colors.surface },
        animatedStyle,
        style,
      ]}
    >
      <Ionicons name="search-outline" size={18} color={focused ? colors.accent : colors.textSecondary} />
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={(e) => onSubmit?.(e.nativeEvent.text)}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        style={[styles.input, { color: colors.text }]}
        onFocus={handleFocus}
        onBlur={handleBlur}
        autoFocus={autoFocus}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        selectionColor={colors.accent}
        accessibilityLabel={placeholder}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={clear}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t('search.clearA11y')}
        >
          <View style={[styles.clearButton, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="close" size={14} color={colors.textSecondary} />
          </View>
        </Pressable>
      ) : null}
    </AnimatedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 14.5,
    paddingVertical: 0,
  },
  placeholder: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 14.5,
  },
  clearButton: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
