import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, spacing, type } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';

type Props = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: keyof typeof Ionicons.glyphMap;
};

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
  actionIcon = 'chevron-forward',
}: Props) {
  const { colors } = useApp();
  return (
    <View style={styles.row}>
      <View style={styles.titleWrap}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          hitSlop={10}
          style={styles.action}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          <Text style={[styles.actionLabel, { color: colors.accent }]}>{actionLabel}</Text>
          <Ionicons name={actionIcon} size={14} color={colors.accent} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  titleWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...type.h2,
  },
  subtitle: {
    ...type.caption,
    fontSize: 12.5,
    lineHeight: 17,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingBottom: 2,
  },
  actionLabel: {
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
});
