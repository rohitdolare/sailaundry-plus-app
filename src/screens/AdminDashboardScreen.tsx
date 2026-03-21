import React from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RegisteredUser } from '../services/customerService';

export type AdminTabId = 'dashboard' | 'branches' | 'create' | 'profile';

type Props = {
  user: RegisteredUser;
  onNavigate: (tab: AdminTabId) => void;
};

function greetingHour() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function AdminDashboardScreen({ user, onNavigate }: Props) {
  const insets = useSafeAreaInsets();
  const firstName = user.name.split(' ')[0] || 'Admin';

  return (
    <ScrollView
      style={styles.scroll}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 8, paddingBottom: 24 }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      <View style={styles.heroGlow} />
      <View style={styles.heroCard}>
        <Text style={styles.heroEyebrow}>{greetingHour()}</Text>
        <Text style={styles.heroTitle}>{firstName} 👋</Text>
        <Text style={styles.heroSub}>You’re in control of branches and teams.</Text>
        <View style={styles.pillRow}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>ADMIN</Text>
          </View>
          <View style={styles.pillOutline}>
            <Text style={styles.pillOutlineText}>Sailaundry Plus</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionLabel}>Jump in</Text>
      <View style={styles.grid}>
        <Pressable
          onPress={() => onNavigate('branches')}
          style={({ pressed }) => [styles.tile, styles.tileBlue, pressed && styles.pressed]}>
          <Text style={styles.tileEmoji}>🏪</Text>
          <Text style={styles.tileTitle}>Branches</Text>
          <Text style={styles.tileSub}>View & manage all locations</Text>
        </Pressable>
        <Pressable
          onPress={() => onNavigate('create')}
          style={({ pressed }) => [styles.tile, styles.tileGreen, pressed && styles.pressed]}>
          <Text style={styles.tileEmoji}>✨</Text>
          <Text style={styles.tileTitle}>New branch</Text>
          <Text style={styles.tileSub}>Add a new service point</Text>
        </Pressable>
        <Pressable
          onPress={() => onNavigate('profile')}
          style={({ pressed }) => [styles.tile, styles.tilePurple, pressed && styles.pressed]}>
          <Text style={styles.tileEmoji}>⚙️</Text>
          <Text style={styles.tileTitle}>Account</Text>
          <Text style={styles.tileSub}>Profile & sign out</Text>
        </Pressable>
      </View>

      <View style={styles.tipCard}>
        <Text style={styles.tipTitle}>Tip</Text>
        <Text style={styles.tipBody}>
          Use the bar below to switch sections anytime — your place in the app is saved per tab.
        </Text>
      </View>
    </ScrollView>
  );
}

const COLORS = {
  dark: '#0F1929',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.55)',
  accent: '#4F8EF7',
  card: 'rgba(255,255,255,0.06)',
  border: 'rgba(255,255,255,0.1)',
};

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: COLORS.dark },
  scrollContent: { paddingHorizontal: 20 },
  heroGlow: {
    position: 'absolute',
    top: -40,
    right: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(79,142,247,0.18)',
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    padding: 22,
    marginBottom: 28,
    overflow: 'hidden',
  },
  heroEyebrow: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  heroTitle: {
    color: COLORS.white,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  heroSub: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    backgroundColor: 'rgba(79,142,247,0.25)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillText: { color: COLORS.accent, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  pillOutline: {
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillOutlineText: { color: COLORS.muted, fontSize: 11, fontWeight: '600' },
  sectionLabel: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  grid: { gap: 12, marginBottom: 24 },
  tile: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
  },
  tileBlue: {
    borderColor: 'rgba(79,142,247,0.35)',
    backgroundColor: 'rgba(79,142,247,0.12)',
  },
  tileGreen: {
    borderColor: 'rgba(52,211,153,0.35)',
    backgroundColor: 'rgba(52,211,153,0.1)',
  },
  tilePurple: {
    borderColor: 'rgba(167,139,250,0.35)',
    backgroundColor: 'rgba(167,139,250,0.1)',
  },
  tileEmoji: { fontSize: 26, marginBottom: 8 },
  tileTitle: { color: COLORS.white, fontSize: 17, fontWeight: '800', marginBottom: 4 },
  tileSub: { color: COLORS.muted, fontSize: 13, lineHeight: 18 },
  tipCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 14,
  },
  tipTitle: { color: COLORS.accent, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  tipBody: { color: COLORS.muted, fontSize: 13, lineHeight: 19 },
  pressed: { opacity: 0.9 },
});
