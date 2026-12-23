import { router } from 'expo-router';
import React, { useCallback, useMemo } from 'react';
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/src/components/EmptyState';
import { RecipeCard } from '@/src/components/RecipeCard';
import { spacing, type } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { useFavorites } from '@/src/hooks/useFavorites';
import { useTranslation } from '@/src/localization';

export default function SavedScreen() {
  const { favorites } = useFavorites();
  const { colors } = useApp();
  const { t, tc } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const columns = width >= 700 ? 3 : 2;
  const cardWidth = useMemo(() => {
    const horizontalPadding = spacing.xl * 2;
    const gap = spacing.md;
    return Math.floor((width - horizontalPadding - gap * (columns - 1)) / columns);
  }, [width, columns]);

  const goExplore = useCallback(() => router.push('/explore'), []);

  const header = (
    <View style={styles.header}>
      <Text style={[styles.title, { color: colors.text }]}>{t('saved.title')}</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {favorites.length === 0
          ? t('saved.subtitleEmpty')
          : tc('saved.subtitle.one', 'saved.subtitle.other', favorites.length, {
              count: favorites.length,
            })}
      </Text>
    </View>
  );

  return (
    <View style={[styles.safe, { paddingTop: insets.top, backgroundColor: colors.bg }]}>
      <FlatList
        key={columns}
        data={favorites}
        keyExtractor={(item) => item.id}
        numColumns={columns}
        ListHeaderComponent={header}
        columnWrapperStyle={columns > 1 ? styles.column : undefined}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => (
          <View style={styles.cell}>
            <RecipeCard recipe={item} width={cardWidth} index={index % 6} />
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="bookmark-outline"
            title={t('saved.emptyTitle')}
            message={t('saved.emptyMessage')}
            actionLabel={t('saved.emptyAction')}
            onAction={goExplore}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  listContent: {
    paddingBottom: spacing.xxl,
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    gap: 4,
  },
  title: {
    ...type.h1,
  },
  subtitle: {
    ...type.small,
    fontSize: 13.5,
  },
  column: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  cell: {
    marginBottom: spacing.lg,
  },
});
