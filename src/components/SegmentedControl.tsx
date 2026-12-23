import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { fonts, radius, spacing } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';

export type SegmentOption<T extends string> = {
  value: T;
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  accessibilityLabel?: string;
};

type Props<T extends string> = {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
};

/** iOS-style segmented control with an animated thumb. */
export function SegmentedControl<T extends string>({ options, value, onChange, style }: Props<T>) {
  const { colors, isDark } = useApp();
  const reduceMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  const position = useSharedValue(selectedIndex);

  useEffect(() => {
    position.value = reduceMotion
      ? selectedIndex
      : withSpring(selectedIndex, { damping: 20, stiffness: 260, mass: 0.7 });
  }, [position, reduceMotion, selectedIndex]);

  const segmentWidth = useMemo(() => {
    const inner = trackWidth - 6;
    return inner > 0 ? inner / options.length : 0;
  }, [trackWidth, options.length]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value * segmentWidth }],
  }));

  const onLayout = (event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.track,
        { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
        style,
      ]}
      accessibilityRole="tablist"
    >
      {trackWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              width: segmentWidth,
              backgroundColor: colors.surface,
              borderColor: isDark ? colors.border : 'rgba(0, 0, 0, 0.04)',
              shadowColor: '#000',
              shadowOpacity: isDark ? 0.4 : 0.12,
            },
            thumbStyle,
          ]}
        />
      ) : null}
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (active) return;
              if (Haptics.selectionAsync) {
                void Haptics.selectionAsync().catch(() => {});
              }
              onChange(option.value);
            }}
            style={styles.option}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={option.accessibilityLabel ?? option.label}
          >
            {option.icon ? (
              <Ionicons
                name={option.icon}
                size={15}
                color={active ? colors.accent : colors.textSecondary}
              />
            ) : null}
            <Text
              style={[styles.label, { color: active ? colors.text : colors.textSecondary }]}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.sm + 1,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
  },
  thumb: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    left: 3,
    borderRadius: radius.xs + 1,
    borderWidth: StyleSheet.hairlineWidth,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 34,
    borderRadius: radius.xs + 1,
    paddingHorizontal: spacing.xs,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
});
