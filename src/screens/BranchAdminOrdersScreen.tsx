import React from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RegisteredUser } from '../services/customerService';
import type { BranchAdminTabId } from './branchAdminTabs';

type Props = {
  user: RegisteredUser;
  onNavigate: (tab: BranchAdminTabId) => void;
};

/** Placeholder until branch order list API exists. */
const SAMPLE_ORDERS = [
  { id: '#2401', label: 'Shirt × 3, Pants × 2', status: 'PROCESSING', date: 'Mar 18', color: '#4F8EF7' },
  { id: '#2398', label: 'Blanket × 1', status: 'PENDING', date: 'Mar 17', color: '#FB923C' },
  { id: '#2391', label: 'Jeans × 2, T-Shirt × 5', status: 'READY', date: 'Mar 15', color: '#34D399' },
];

export default function BranchAdminOrdersScreen({ user, onNavigate }: Props) {
  const insets = useSafeAreaInsets();
  const firstName = user.name.split(' ')[0] || 'there';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.inner, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View>
            <View style={styles.badge}>
              <Ionicons name="shield-checkmark" size={14} color="#C4B5FD" />
              <Text style={styles.badgeText}>BRANCH</Text>
            </View>
            <Text style={styles.title}>Orders</Text>
            <Text style={styles.sub}>Hello, {firstName} — branch orders will sync here.</Text>
          </View>
        </View>

        <Pressable
          onPress={() => onNavigate('addOrder')}
          style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}>
          <Ionicons name="add-circle" size={22} color="#fff" />
          <Text style={styles.ctaText}>New order</Text>
        </Pressable>

        <Text style={styles.sectionLabel}>Recent</Text>
        <View style={styles.list}>
          {SAMPLE_ORDERS.map(order => (
            <Pressable
              key={order.id}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
              <View style={[styles.statusBar, { backgroundColor: order.color }]} />
              <View style={styles.cardBody}>
                <View style={styles.cardTop}>
                  <Text style={styles.orderId}>{order.id}</Text>
                  <Text style={styles.orderDate}>{order.date}</Text>
                </View>
                <Text style={styles.orderItems}>{order.label}</Text>
                <View style={[styles.chip, { backgroundColor: `${order.color}18` }]}>
                  <Text style={[styles.chipText, { color: order.color }]}>{order.status}</Text>
                </View>
              </View>
            </Pressable>
          ))}
        </View>

        <Text style={styles.hint}>
          Connect your backend list endpoint to replace sample rows.
        </Text>
      </ScrollView>
    </View>
  );
}

const COLORS = {
  dark: '#0F1929',
  card: '#161F2E',
  border: 'rgba(255,255,255,0.08)',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.5)',
  accent: '#A78BFA',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark },
  scroll: { flex: 1 },
  inner: { paddingHorizontal: 24, paddingTop: 8 },
  headerRow: { marginBottom: 20 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(167,139,250,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.35)',
    marginBottom: 12,
  },
  badgeText: {
    color: '#C4B5FD',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.5,
  },
  sub: {
    fontSize: 14,
    color: COLORS.muted,
    marginTop: 6,
    lineHeight: 20,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(167,139,250,0.35)',
    marginBottom: 28,
  },
  ctaPressed: { opacity: 0.88 },
  ctaText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  list: { gap: 12 },
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  cardPressed: { opacity: 0.92 },
  statusBar: { width: 4 },
  cardBody: { flex: 1, padding: 14 },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  orderId: { fontSize: 16, fontWeight: '800', color: COLORS.white },
  orderDate: { fontSize: 13, color: COLORS.muted },
  orderItems: { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginBottom: 10 },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  chipText: { fontSize: 11, fontWeight: '800' },
  hint: {
    marginTop: 20,
    fontSize: 12,
    color: 'rgba(255,255,255,0.35)',
    lineHeight: 18,
  },
});
