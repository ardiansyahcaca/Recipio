import React, { useEffect } from 'react';
import {
  StyleSheet,
  View,
  useWindowDimensions,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { radius, spacing } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';

const AnimatedView = Animated.createAnimatedComponent(View);

type SkeletonProps = {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
};

export function Skeleton({ width = '100%', height = 16, borderRadius = radius.sm, style }: SkeletonProps) {
  const { colors } = useApp();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0.55);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 0.7;
      return;
    }
    opacity.value = withRepeat(
      withTiming(1, { duration: 850, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
    return () => cancelAnimation(opacity);
  }, [opacity, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <AnimatedView
      style={[
        { width, height, borderRadius, backgroundColor: colors.skeleton },
        animatedStyle,
        style,
      ]}
    />
  );
}

export function RecipeCardSkeleton({ width }: { width?: number }) {
  return (
    <View style={[width ? { width } : styles.flexItem]}>
      <Skeleton height={170} borderRadius={radius.md} />
      <View style={styles.body}>
        <Skeleton width="38%" height={9} />
        <Skeleton width="88%" height={14} />
        <Skeleton width="52%" height={10} />
      </View>
    </View>
  );
}

export function RecipeGridSkeleton() {
  const { width } = useWindowDimensions();
  const columns = width >= 700 ? 3 : 2;
  const cardWidth = Math.floor((width - spacing.xl * 2 - spacing.md * (columns - 1)) / columns);
  return (
    <View style={styles.grid}>
      {Array.from({ length: columns * 2 }).map((_, i) => (
        <RecipeCardSkeleton key={i} width={cardWidth} />
      ))}
    </View>
  );
}

export function HorizontalCardsSkeleton() {
  return (
    <View style={styles.row}>
      {[0, 1, 2].map((i) => (
        <RecipeCardSkeleton key={i} width={156} />
      ))}
    </View>
  );
}

export function DetailSkeleton() {
  const { colors } = useApp();
  return (
    <View style={[styles.detail, { backgroundColor: colors.bg }]}>
      <Skeleton height={300} borderRadius={0} />
      <View style={styles.detailBody}>
        <Skeleton width="30%" height={14} />
        <Skeleton width="82%" height={26} />
        <Skeleton width="60%" height={13} />
        <View style={styles.detailGap} />
        <Skeleton width="42%" height={18} />
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width="100%" height={40} borderRadius={radius.xs} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flexItem: {
    flex: 1,
  },
  body: {
    paddingTop: 10,
    gap: 7,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.xl,
    columnGap: spacing.md,
    rowGap: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  detail: {
    flex: 1,
  },
  detailBody: {
    padding: spacing.xl,
    gap: spacing.md,
  },
  detailGap: {
    height: spacing.sm,
  },
});
