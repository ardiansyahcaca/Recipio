import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SegmentedControl } from '@/src/components/SegmentedControl';
import { fonts, radius, spacing, type } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { useShoppingList } from '@/src/hooks/useShoppingList';
import { useTranslation, type Language, type TranslationKey } from '@/src/localization';
import type { ThemePreference } from '@/src/types/recipe';

const THEME_OPTIONS: { value: ThemePreference; labelKey: TranslationKey; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'light', labelKey: 'profile.themeLight', icon: 'sunny-outline' },
  { value: 'dark', labelKey: 'profile.themeDark', icon: 'moon-outline' },
  { value: 'system', labelKey: 'profile.themeSystem', icon: 'phone-portrait-outline' },
];

const LANGUAGE_OPTIONS: { value: Language; labelKey: TranslationKey }[] = [
  { value: 'id', labelKey: 'profile.langId' },
  { value: 'en', labelKey: 'profile.langEn' },
];

export default function ProfileScreen() {
  const {
    colors,
    profile,
    favorites,
    recent,
    history,
    setProfileName,
    setThemePreference,
    setLanguage,
    clearHistory,
  } = useApp();
  const { t, tc, language } = useTranslation();
  const { pendingCount, shopping } = useShoppingList();
  const insets = useSafeAreaInsets();

  const [nameInput, setNameInput] = useState(profile.name);

  // Keep the field in sync if the stored name changes.
  useEffect(() => {
    setNameInput(profile.name);
  }, [profile.name]);

  const saveName = useCallback(() => {
    const next = nameInput.trim();
    if (next !== profile.name) setProfileName(next);
  }, [nameInput, profile.name, setProfileName]);

  const version = Constants.expoConfig?.version ?? '1.0.0';
  const displayName = profile.name.trim();
  const initial = displayName ? displayName.charAt(0).toUpperCase() : null;
  const locale = language === 'id' ? 'id-ID' : 'en-US';

  const formatSessionDate = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const sameDay =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();
    if (sameDay) {
      return t('profile.today', {
        time: date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
      });
    }
    return date.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const stats = [
    { labelKey: 'profile.stats.saved' as TranslationKey, value: favorites.length },
    { labelKey: 'profile.stats.sessions' as TranslationKey, value: history.length },
    { labelKey: 'profile.stats.recent' as TranslationKey, value: recent.length },
    { labelKey: 'profile.stats.toBuy' as TranslationKey, value: pendingCount },
  ];

  const shownHistory = history.slice(0, 5);

  return (
    <View style={[styles.safe, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{t('profile.title')}</Text>
        </View>

        {/* Identity */}
        <View style={styles.section}>
          <View style={styles.identityRow}>
            <View style={[styles.avatar, { backgroundColor: colors.accentSoft }]}>
              {initial ? (
                <Text style={[styles.avatarText, { color: colors.accent }]}>{initial}</Text>
              ) : (
                <Ionicons name="person-outline" size={24} color={colors.accent} />
              )}
            </View>
            <View style={styles.identityText}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {displayName || t('profile.defaultName')}
              </Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]} numberOfLines={1}>
                {shopping.length > 0
                  ? tc('profile.subtitleItems.one', 'profile.subtitleItems.other', shopping.length, {
                      count: shopping.length,
                    })
                  : t('profile.subtitleEmpty')}
              </Text>
            </View>
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {t('profile.displayNameLabel')}
          </Text>
          <View style={[styles.inputWrap, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TextInput
              value={nameInput}
              onChangeText={setNameInput}
              onBlur={saveName}
              onSubmitEditing={saveName}
              placeholder={t('profile.displayNamePlaceholder')}
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.text }]}
              maxLength={40}
              returnKeyType="done"
              selectionColor={colors.accent}
              accessibilityLabel={t('profile.nameA11y')}
            />
            {nameInput !== profile.name ? (
              <Pressable
                onPress={saveName}
                style={[styles.saveButton, { backgroundColor: colors.accent }]}
                accessibilityRole="button"
                accessibilityLabel={t('profile.saveA11y')}
              >
                <Text style={[styles.saveText, { color: colors.onAccent }]}>{t('profile.save')}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Stats strip */}
        <View style={[styles.statsStrip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {stats.map((stat, index) => (
            <React.Fragment key={stat.labelKey}>
              {index > 0 ? <View style={[styles.statDivider, { backgroundColor: colors.border }]} /> : null}
              <View style={styles.stat}>
                <Text style={[styles.statValue, { color: colors.text }]}>{stat.value}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]} numberOfLines={2}>
                  {t(stat.labelKey)}
                </Text>
              </View>
            </React.Fragment>
          ))}
        </View>

        {/* Appearance */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('profile.appearanceTitle')}
          </Text>
          <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
            {t('profile.appearanceSub')}
          </Text>
          <SegmentedControl<ThemePreference>
            value={profile.theme}
            onChange={setThemePreference}
            style={styles.segmentControl}
            options={THEME_OPTIONS.map((option) => {
              const label = t(option.labelKey);
              return {
                value: option.value,
                label,
                icon: option.icon,
                accessibilityLabel: t('profile.themeA11y', { name: label }),
              };
            })}
          />
        </View>

        {/* Language */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('profile.languageTitle')}
          </Text>
          <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
            {t('profile.languageSub')}
          </Text>
          <SegmentedControl<Language>
            value={profile.language}
            onChange={setLanguage}
            style={styles.segmentControl}
            options={LANGUAGE_OPTIONS.map((option) => {
              const label = t(option.labelKey);
              return {
                value: option.value,
                label,
                accessibilityLabel: t('profile.languageA11y', { name: label }),
              };
            })}
          />
        </View>

        {/* Cooking history */}
        <View style={styles.section}>
          <View style={styles.cardHead}>
            <View style={styles.cardHeadText}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t('profile.historyTitle')}
              </Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                {history.length === 0
                  ? t('profile.historyEmpty')
                  : tc('profile.historySub.one', 'profile.historySub.other', shownHistory.length, {
                      count: shownHistory.length,
                    })}
              </Text>
            </View>
            {history.length > 0 ? (
              <Pressable
                onPress={clearHistory}
                accessibilityRole="button"
                accessibilityLabel={t('profile.clearA11y')}
                hitSlop={8}
              >
                <Text style={[styles.clearLink, { color: colors.accent }]}>{t('profile.clear')}</Text>
              </Pressable>
            ) : null}
          </View>
          {shownHistory.length > 0 ? (
            <View
              style={[
                styles.historyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {shownHistory.map((session, index) => (
                <View
                  key={session.id}
                  style={[
                    styles.historyRow,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.historyText}>
                    <Text style={[styles.historyName, { color: colors.text }]} numberOfLines={1}>
                      {session.recipeName}
                    </Text>
                    <Text style={[styles.historyDate, { color: colors.textSecondary }]}>
                      {formatSessionDate(session.completedAt)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* About */}
        <View style={[styles.section, styles.about]}>
          <Text style={[styles.aboutBrand, { color: colors.text }]}>
            {t('home.brand')}
            <Text style={{ color: colors.highlight }}>.</Text>
          </Text>
          <Text style={[styles.version, { color: colors.textSecondary }]}>
            {t('profile.version', { version })}
          </Text>
          <Text style={[styles.aboutBody, { color: colors.textSecondary }]}>
            {t('profile.aboutBody')}
          </Text>
        </View>

        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    paddingBottom: spacing.xl,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  title: {
    ...type.h1,
  },
  section: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xxl,
    gap: spacing.sm,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fonts.bold,
    fontSize: 23,
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...type.h2,
  },
  cardSub: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  label: {
    ...type.label,
    marginTop: spacing.xs,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 14.5,
    paddingVertical: 0,
  },
  saveButton: {
    paddingHorizontal: spacing.md,
    height: 32,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.xl,
    marginBottom: spacing.xxl,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.lg,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
    gap: 2,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
  },
  statValue: {
    fontFamily: fonts.bold,
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.4,
  },
  statLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },
  sectionTitle: {
    ...type.h3,
  },
  segmentControl: {
    marginTop: spacing.xs,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  cardHeadText: {
    flex: 1,
    gap: 2,
  },
  clearLink: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    paddingTop: 2,
  },
  historyCard: {
    marginTop: spacing.xs,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    overflow: 'hidden',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  historyText: {
    flex: 1,
    gap: 1,
  },
  historyName: {
    fontFamily: fonts.semibold,
    fontSize: 14.5,
    lineHeight: 19,
  },
  historyDate: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
  },
  about: {
    gap: 4,
  },
  aboutBrand: {
    fontFamily: fonts.extrabold,
    fontSize: 21,
    letterSpacing: -0.5,
  },
  version: {
    fontFamily: fonts.medium,
    fontSize: 12,
    marginBottom: spacing.xs,
  },
  aboutBody: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    lineHeight: 21,
  },
});
