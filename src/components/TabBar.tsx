import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { absoluteFill, fonts, radius, spacing } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { useTranslation, type TranslationKey } from '@/src/localization';

type IconPair = { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap };

const TAB_META: Record<string, { labelKey: TranslationKey; icon: IconPair }> = {
  index: { labelKey: 'tabs.home', icon: { active: 'home', inactive: 'home-outline' } },
  explore: { labelKey: 'tabs.explore', icon: { active: 'compass', inactive: 'compass-outline' } },
  saved: { labelKey: 'tabs.saved', icon: { active: 'bookmark', inactive: 'bookmark-outline' } },
  shopping: {
    labelKey: 'tabs.shopping',
    icon: { active: 'bag-handle', inactive: 'bag-handle-outline' },
  },
  profile: { labelKey: 'tabs.profile', icon: { active: 'person', inactive: 'person-outline' } },
};

function TabItem({
  focused,
  label,
  icon,
  badge,
  onPress,
  onLongPress,
}: {
  focused: boolean;
  label: string;
  icon: IconPair;
  badge?: number;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const { colors } = useApp();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = reduceMotion
      ? focused
        ? 1
        : 0
      : withSpring(focused ? 1 : 0, { damping: 16, stiffness: 210, mass: 0.6 });
  }, [focused, progress, reduceMotion]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scaleX: 0.6 + progress.value * 0.4 }, { scaleY: 0.8 + progress.value * 0.2 }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + progress.value * 0.06 }, { translateY: -progress.value * 1 }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={styles.item}
    >
      <View style={styles.iconWrap}>
        <Animated.View
          style={[styles.pill, { backgroundColor: colors.accentSoft }, pillStyle]}
          pointerEvents="none"
        />
        <Animated.View style={iconStyle}>
          <Ionicons
            name={focused ? icon.active : icon.inactive}
            size={21}
            color={focused ? colors.accent : colors.textTertiary}
          />
        </Animated.View>
        {badge && badge > 0 ? (
          <View style={[styles.badge, { backgroundColor: colors.highlight, borderColor: colors.tabBar }]}>
            <Text style={[styles.badgeText, { color: colors.onAccent }]}>
              {badge > 9 ? '9+' : badge}
            </Text>
          </View>
        ) : null}
      </View>
      <Text
        style={[styles.label, { color: focused ? colors.accent : colors.textSecondary }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function RecipioTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { colors, isDark, shopping } = useApp();
  const { t } = useTranslation();
  const pending = shopping.filter((i) => !i.purchased).length;

  const items = state.routes.map((route, index) => {
    const meta = TAB_META[route.name] ?? {
      labelKey: 'tabs.home' as TranslationKey,
      icon: { active: 'ellipse' as const, inactive: 'ellipse-outline' as const },
    };
    const focused = state.index === index;

    const onPress = () => {
      const event = emitter.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (Haptics.selectionAsync) {
        void Haptics.selectionAsync().catch(() => {});
      }
      if (!focused && !event.defaultPrevented) {
        navigateToTab(route.key);
      }
    };

    const onLongPress = () => {
      emitter.emit({ type: 'tabLongPress', target: route.key });
    };

    return (
      <TabItem
        key={route.key}
        focused={focused}
        label={t(meta.labelKey)}
        icon={meta.icon}
        badge={route.name === 'shopping' ? pending : undefined}
        onPress={onPress}
        onLongPress={onLongPress}
      />
    );
  });

  const barStyle = [
    styles.bar,
    {
      borderColor: colors.border,
      paddingBottom: Math.max(insets.bottom, 10),
    },
  ];

  // Frosted, translucent bar on iOS. Other platforms keep the solid surface.
  if (Platform.OS === 'ios') {
    return (
      <View style={styles.barShadow}>
        <BlurView
          intensity={80}
          tint={isDark ? 'dark' : 'light'}
          style={[barStyle, { backgroundColor: isDark ? 'rgba(16, 25, 32, 0.78)' : 'rgba(255, 255, 255, 0.8)' }]}
        >
          {items}
        </BlurView>
      </View>
    );
  }

  return (
    <View style={[barStyle, { backgroundColor: colors.tabBar }]}>
      {items}
    </View>
  );
}

const styles = StyleSheet.create({
  barShadow: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 9,
    paddingHorizontal: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  iconWrap: {
    width: 44,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    ...absoluteFill,
    borderRadius: radius.full,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: 3,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: 9,
    lineHeight: 11,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
});
