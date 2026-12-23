import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, radius, spacing, type } from '@/src/constants/theme';
import { useApp } from '@/src/context/AppContext';
import { useTranslation } from '@/src/localization';

export default function NotFoundScreen() {
  const { colors } = useApp();
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ title: t('notFound.title'), headerShown: false }} />
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        <View style={[styles.iconWrap, { backgroundColor: colors.accentSoft }]}>
          <Ionicons name="restaurant-outline" size={26} color={colors.accent} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>{t('notFound.title')}</Text>
        <Text style={[styles.message, { color: colors.textSecondary }]}>{t('notFound.message')}</Text>
        <Pressable
          onPress={() => router.replace('/')}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Text style={[styles.buttonText, { color: colors.onAccent }]}>{t('notFound.button')}</Text>
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    ...type.h2,
    textAlign: 'center',
  },
  message: {
    fontFamily: fonts.regular,
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: 'center',
  },
  button: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.xl,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontFamily: fonts.semibold,
    fontSize: 14.5,
  },
});
