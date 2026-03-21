import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RegisteredUser } from '../services/customerService';
import { Branch } from '../services/branchService';
import AdminDashboardScreen, { AdminTabId } from './AdminDashboardScreen';
import BranchListScreen from './BranchListScreen';
import CreateBranchScreen from './CreateBranchScreen';
import ProfileScreen from './ProfileScreen';

type Props = {
  user: RegisteredUser;
  accessToken: string | null;
  activeTab: AdminTabId;
  onTabChange: (tab: AdminTabId) => void;
  onBranchPress: (branch: Branch) => void;
  onLogout: () => void;
};

const TABS = [
  { id: 'dashboard' as const, label: 'Home', iconActive: 'home' as const, iconInactive: 'home-outline' as const },
  {
    id: 'branches' as const,
    label: 'Branches',
    iconActive: 'storefront' as const,
    iconInactive: 'storefront-outline' as const,
  },
  { id: 'create' as const, label: 'New', iconActive: 'add-circle' as const, iconInactive: 'add-circle-outline' as const },
  { id: 'profile' as const, label: 'You', iconActive: 'person' as const, iconInactive: 'person-outline' as const },
] satisfies readonly { id: AdminTabId; label: string; iconActive: string; iconInactive: string }[];

export default function AdminShell({
  user,
  accessToken,
  activeTab,
  onTabChange,
  onBranchPress,
  onLogout,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        {activeTab === 'dashboard' ? (
          <AdminDashboardScreen user={user} onNavigate={onTabChange} />
        ) : null}
        {activeTab === 'branches' ? (
          <BranchListScreen
            accessToken={accessToken}
            embedded
            onBranchPress={onBranchPress}
          />
        ) : null}
        {activeTab === 'create' ? (
          <CreateBranchScreen accessToken={accessToken} embedded onTabChange={onTabChange} />
        ) : null}
        {activeTab === 'profile' ? (
          <ProfileScreen user={user} accessToken={accessToken} embedded onLogout={onLogout} />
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
  accent: '#4F8EF7',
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
    paddingHorizontal: 6,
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
  tabLabel: { fontSize: 10, fontWeight: '600', color: COLORS.muted },
  tabLabelActive: { color: COLORS.white, fontWeight: '700' },
});
