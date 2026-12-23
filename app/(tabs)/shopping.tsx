import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  Layout,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/src/components/EmptyState';
import { fonts, radius, spacing, type } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { useShoppingList } from '@/src/hooks/useShoppingList';
import { useTranslation } from '@/src/localization';
import type { ShoppingItem } from '@/src/types/recipe';

type Section = { key: string; recipeName: string | null; data: ShoppingItem[] };

function ShoppingRow({
  item,
  onToggle,
  onRemove,
}: {
  item: ShoppingItem;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const { colors } = useApp();
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);

  const handleToggle = useCallback(() => {
    if (!reduceMotion) {
      scale.value = withSequence(
        withTiming(0.88, { duration: 80 }),
        withSpring(1.1, { damping: 11, stiffness: 300 }),
        withSpring(1, { damping: 15, stiffness: 220 })
      );
    }
    onToggle(item.id);
  }, [item.id, onToggle, reduceMotion, scale]);

  const checkboxStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      layout={reduceMotion ? undefined : Layout.springify().damping(18)}
      style={[styles.row, { borderBottomColor: colors.border }]}
    >
      <Pressable
        onPress={handleToggle}
        style={styles.rowMain}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.purchased }}
        accessibilityLabel={item.name}
      >
        <Animated.View
          style={[
            styles.checkbox,
            {
              borderColor: item.purchased ? colors.accent : colors.border,
              backgroundColor: item.purchased ? colors.accent : 'transparent',
            },
            checkboxStyle,
          ]}
        >
          {item.purchased ? <Ionicons name="checkmark" size={14} color={colors.onAccent} /> : null}
        </Animated.View>
        <View style={styles.rowText}>
          <Text
            style={[
              styles.itemName,
              { color: item.purchased ? colors.textTertiary : colors.text },
              item.purchased && styles.strikethrough,
            ]}
          >
            {item.name}
          </Text>
        </View>
      </Pressable>
      <Pressable
        onPress={() => onRemove(item.id)}
        hitSlop={10}
        style={styles.removeButton}
        accessibilityRole="button"
        accessibilityLabel={t('shopping.removeA11y', { name: item.name })}
      >
        <Ionicons name="close" size={18} color={colors.textTertiary} />
      </Pressable>
    </Animated.View>
  );
}

export default function ShoppingScreen() {
  const { colors } = useApp();
  const { t, tc } = useTranslation();
  const insets = useSafeAreaInsets();
  const {
    shopping,
    groups,
    purchasedCount,
    pendingCount,
    addToShoppingList,
    toggleShoppingPurchased,
    removeShoppingItem,
    clearPurchased,
  } = useShoppingList();

  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const showFeedback = useCallback((message: string) => {
    setFeedback(message);
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    feedbackTimer.current = setTimeout(() => setFeedback(null), 2200);
  }, []);

  const addItem = useCallback(() => {
    const name = text.trim();
    if (!name) return;
    const result = addToShoppingList([{ name }]);
    if (result.added > 0) {
      setText('');
      showFeedback(t('shopping.added', { name }));
    } else {
      showFeedback(t('shopping.already', { name }));
    }
  }, [text, addToShoppingList, showFeedback, t]);

  const sections = useMemo<Section[]>(
    () => groups.map((g) => ({ key: g.key, recipeName: g.recipeName, data: g.items })),
    [groups]
  );

  const header = (
    <View>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{t('shopping.title')}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {shopping.length === 0
            ? t('shopping.emptySubtitle')
            : tc('shopping.subtitle.one', 'shopping.subtitle.other', pendingCount, {
                pending: pendingCount,
                purchased: purchasedCount,
              })}
        </Text>
      </View>

      <View style={styles.addWrap}>
        <View style={[styles.inputWrap, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TextInput
            ref={inputRef}
            value={text}
            onChangeText={setText}
            onSubmitEditing={addItem}
            placeholder={t('shopping.placeholder')}
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.text }]}
            returnKeyType="done"
            maxLength={60}
            selectionColor={colors.accent}
          />
        </View>
        <Pressable
          onPress={addItem}
          disabled={!text.trim()}
          style={({ pressed }) => [
            styles.addButton,
            {
              backgroundColor: colors.accent,
              opacity: !text.trim() ? 0.4 : pressed ? 0.85 : 1,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('shopping.addA11y')}
        >
          <Ionicons name="add" size={22} color={colors.onAccent} />
        </Pressable>
      </View>

      <View style={styles.feedbackWrap}>
        {feedback ? (
          <Animated.Text
            entering={FadeIn.duration(180)}
            style={[styles.feedback, { color: colors.accent }]}
          >
            {feedback}
          </Animated.Text>
        ) : null}
      </View>

      {purchasedCount > 0 ? (
        <View style={styles.toolbar}>
          <Text style={[styles.toolbarText, { color: colors.textSecondary }]}>
            {tc('shopping.purchasedCount.one', 'shopping.purchasedCount.other', purchasedCount, {
              count: purchasedCount,
            })}
          </Text>
          <Pressable
            onPress={clearPurchased}
            hitSlop={8}
            style={styles.clearButton}
            accessibilityRole="button"
            accessibilityLabel={t('shopping.clearA11y')}
          >
            <Text style={[styles.clearText, { color: colors.accent }]}>
              {t('shopping.clearCompleted')}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.safe, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            icon="bag-handle-outline"
            title={t('shopping.emptyTitle')}
            message={t('shopping.emptyMessage')}
          />
        }
        renderSectionHeader={({ section }) => (
          <View style={[styles.sectionHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]} numberOfLines={1}>
              {section.recipeName
                ? t('shopping.fromRecipe', { name: section.recipeName })
                : section.key === 'manual'
                  ? t('shopping.otherItems')
                  : t('shopping.recipeIngredients')}
            </Text>
            <Text style={[styles.sectionCount, { color: colors.textTertiary }]}>
              {section.data.length}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <ShoppingRow
            item={item}
            onToggle={toggleShoppingPurchased}
            onRemove={removeShoppingItem}
          />
        )}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        style={{ paddingTop: insets.top }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingBottom: spacing.xxl,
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
  addWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 14.5,
    paddingVertical: 0,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackWrap: {
    minHeight: 26,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: 4,
  },
  feedback: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  toolbarText: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
  },
  clearButton: {
    paddingVertical: 4,
  },
  clearText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  sectionTitle: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  sectionCount: {
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.xl,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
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
  rowText: {
    flex: 1,
  },
  itemName: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 20,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
  removeButton: {
    paddingLeft: spacing.md,
    paddingVertical: spacing.xs,
  },
});
