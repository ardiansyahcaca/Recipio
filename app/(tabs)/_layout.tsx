import { Tabs } from 'expo-router';
import React from 'react';

import { RecipioTabBar } from '@/src/components/TabBar';
import { useApp } from '@/src/context/AppContext';
import { useTranslation } from '@/src/localization';

export default function TabLayout() {
  const { colors } = useApp();
  const { t } = useTranslation();

  return (
    <Tabs
      tabBar={(props) => <RecipioTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="explore" options={{ title: t('tabs.explore') }} />
      <Tabs.Screen name="saved" options={{ title: t('tabs.saved') }} />
      <Tabs.Screen name="shopping" options={{ title: t('tabs.shopping') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile') }} />
    </Tabs>
  );
}
