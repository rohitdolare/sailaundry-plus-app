import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RegisteredUser } from '../services/customerService';
import BranchAdminOrdersScreen from './BranchAdminOrdersScreen';
import BranchAdminAddOrderScreen from './BranchAdminAddOrderScreen';
import BranchAdminAddCustomerScreen from './BranchAdminAddCustomerScreen';
import BranchAdminCatalogScreen from './BranchAdminCatalogScreen';
import ProfileScreen from './ProfileScreen';
import type { BranchAdminTabId } from './branchAdminTabs';

export type { BranchAdminTabId };

type Props = {
  user: RegisteredUser;
  accessToken: string | null;
  activeTab: BranchAdminTabId;
  onTabChange: (tab: BranchAdminTabId) => void;
  onLogout: () => void;
};

const TABS = [
  {
    id: 'orders' as const,
    label: 'Orders',
    iconActive: 'receipt' as const,
    iconInactive: 'receipt-outline' as const,
  },
  {
    id: 'addOrder' as const,
    label: 'New',
    iconActive: 'add-circle' as const,
    iconInactive: 'add-circle-outline' as const,
  },
  {
    id: 'customers' as const,
    label: 'Customers',
    iconActive: 'person-add' as const,
    iconInactive: 'person-add-outline' as const,
  },
  {
    id: 'catalog' as const,
    label: 'Catalog',
    iconActive: 'pricetags' as const,
    iconInactive: 'pricetags-outline' as const,
  },
  {
    id: 'profile' as const,
    label: 'You',
    iconActive: 'person' as const,
    iconInactive: 'person-outline' as const,
  },
] satisfies readonly {
  id: BranchAdminTabId;
  label: string;
  iconActive: string;
  iconInactive: string;
}[];

export default function BranchAdminShell({
  user,
  accessToken,
  activeTab,
  onTabChange,
  onLogout,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        {activeTab === 'orders' ? (
          <BranchAdminOrdersScreen user={user} onNavigate={onTabChange} />
        ) : null}
        {activeTab === 'addOrder' ? (
          <BranchAdminAddOrderScreen
            user={user}
            accessToken={accessToken}
            onNavigate={onTabChange}
          />
        ) : null}
        {activeTab === 'customers' ? (
          <BranchAdminAddCustomerScreen user={user} />
        ) : null}
        {activeTab === 'catalog' ? (
          <BranchAdminCatalogScreen user={user} accessToken={accessToken} />
        ) : null}
        {activeTab === 'profile' ? (
          <ProfileScreen user={user} embedded onLogout={onLogout} />
        ) : null}
      </View>

      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {TABS.map(tab => {
          const active = activeTab === tab.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => onTabChange(tab.id)}
              style={({ pressed }) => [styles.tabItem, pressed && styles.tabPressed]}>
              <Ionicons
                name={active ? tab.iconActive : tab.iconInactive}
                size={24}
                color={active ? COLORS.accent : COLORS.muted}
                style={styles.tabIcon}
              />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const COLORS = {
  dark: '#0F1929',
  bar: '#121a28',
  border: 'rgba(255,255,255,0.08)',
  muted: 'rgba(255,255,255,0.45)',
  accent: '#A78BFA',
  white: '#FFFFFF',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark },
  content: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.bar,
    paddingTop: 8,
    paddingHorizontal: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    gap: 2,
  },
  tabPressed: { opacity: 0.75 },
  tabIcon: { marginBottom: 1 },
  tabLabel: { fontSize: 9, fontWeight: '600', color: COLORS.muted, textAlign: 'center' },
  tabLabelActive: { color: COLORS.white, fontWeight: '700' },
});
