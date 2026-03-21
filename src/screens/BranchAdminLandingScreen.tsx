import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiRequestError } from '../services/apiClient';
import { RegisteredUser } from '../services/customerService';
import { Order, getOrderCustomerDisplay, listOrders } from '../services/orderService';
import type { BranchAdminTabId } from './branchAdminTabs';

type Props = {
  user: RegisteredUser;
  accessToken: string | null;
  onNavigate: (tab: BranchAdminTabId) => void;
};

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

function statusColor(status: string) {
  const normalized = (status || '').toUpperCase();
  if (normalized === 'CREATED') return '#FB923C';
  if (normalized === 'DONE') return '#4F8EF7';
  if (normalized === 'PAID') return '#34D399';
  return '#A78BFA';
}

function normalizeStatus(status: string) {
  return (status || '').toUpperCase();
}

export default function BranchAdminLandingScreen({ user, accessToken, onNavigate }: Props) {
  const insets = useSafeAreaInsets();
  const firstName = user.name.split(' ')[0] || 'there';
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!accessToken) {
      setError('Missing session. Please login again.');
      setOrders([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (!user.branchId) {
      setError('Branch is not assigned to your account.');
      setOrders([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setError('');
    try {
      const data = await listOrders(accessToken);
      const branchOrders = (data.orders || []).filter(order => order.branchId === user.branchId);
      setOrders(branchOrders);
    } catch (e) {
      if (e instanceof ApiRequestError) setError(e.message || 'Unable to fetch branch data.');
      else setError('Network error. Pull to refresh.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken, user.branchId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const sorted = useMemo(
    () =>
      [...orders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [orders],
  );

  const stats = useMemo(() => {
    const created = sorted.filter(order => normalizeStatus(order.status) === 'CREATED').length;
    const done = sorted.filter(order => normalizeStatus(order.status) === 'DONE').length;
    const paid = sorted.filter(order => normalizeStatus(order.status) === 'PAID').length;
    return { total: sorted.length, created, done, paid };
  }, [sorted]);

  const recentOrders = sorted.slice(0, 5);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.inner, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={COLORS.accent}
          />
        }
        showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <View style={styles.badge}>
            <Ionicons name="sparkles-outline" size={14} color="#C4B5FD" />
            <Text style={styles.badgeText}>BRANCH OVERVIEW</Text>
          </View>
          <Text style={styles.title}>Hi, {firstName}</Text>
          <Text style={styles.sub}>Track your branch and jump into your next action quickly.</Text>
          {user.branch?.name ? <Text style={styles.branchNameText}>{user.branch.name}</Text> : null}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.total}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.created}</Text>
              <Text style={styles.statLabel}>Created</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.done + stats.paid}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => onNavigate('orders')}
            style={({ pressed }) => [styles.primaryCta, pressed && styles.ctaPressed]}>
            <Ionicons name="receipt-outline" size={18} color="#C4B5FD" />
            <Text style={styles.primaryCtaText}>Open Orders List</Text>
          </Pressable>
          <Pressable
            onPress={() => onNavigate('broadcast')}
            style={({ pressed }) => [styles.secondaryCta, pressed && styles.ctaPressed]}>
            <Ionicons name="megaphone-outline" size={18} color="#C4B5FD" />
            <Text style={styles.secondaryCtaText}>Send Broadcast</Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={COLORS.accent} />
            <Text style={styles.mutedText}>Loading branch snapshot...</Text>
          </View>
        ) : null}
        {!loading && error ? <Text style={styles.errorText}>{error}</Text> : null}

        {!loading && !error ? (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionLabel}>Recent Activity</Text>
              <Pressable onPress={() => onNavigate('orders')}>
                <Text style={styles.linkText}>See all</Text>
              </Pressable>
            </View>
            {recentOrders.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="receipt-outline" size={22} color="rgba(255,255,255,0.45)" />
                <Text style={styles.emptyTitle}>No orders yet</Text>
                <Text style={styles.emptySub}>Create your first order to start operations.</Text>
              </View>
            ) : (
              <View style={styles.list}>
                {recentOrders.map(order => {
                  const color = statusColor(order.status);
                  const customer = getOrderCustomerDisplay(order);
                  return (
                    <Pressable
                      key={order.id}
                      onPress={() => onNavigate('orders')}
                      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
                      <View style={[styles.statusBar, { backgroundColor: color }]} />
                      <View style={styles.cardBody}>
                        <View style={styles.cardTop}>
                          <Text style={styles.orderId}>
                            {order.orderNumber ||
                              (order.orderSequence ? `#${order.orderSequence}` : `#${order.id.slice(-6)}`)}
                          </Text>
                          <Text style={styles.orderDate}>{formatDate(order.createdAt)}</Text>
                        </View>
                        {customer ? (
                          <Text style={styles.customerHint} numberOfLines={1}>
                            {customer.name} · {customer.phone}
                          </Text>
                        ) : null}
                        <View style={[styles.chip, { backgroundColor: `${color}20` }]}>
                          <Text style={[styles.chipText, { color }]}>{order.status}</Text>
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        ) : null}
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
  inner: { paddingHorizontal: 20, paddingTop: 10 },
  heroCard: {
    borderRadius: 18,
    padding: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    gap: 10,
    marginBottom: 14,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(167,139,250,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.35)',
  },
  badgeText: { color: '#C4B5FD', fontSize: 10, fontWeight: '700', letterSpacing: 0.7 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.white, letterSpacing: -0.5 },
  sub: { fontSize: 13, color: COLORS.muted, lineHeight: 18 },
  branchNameText: { color: 'rgba(255,255,255,0.72)', fontSize: 12, fontWeight: '600', marginTop: -2 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(15,25,41,0.6)',
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  statValue: { color: COLORS.white, fontSize: 18, fontWeight: '800' },
  statLabel: { color: COLORS.muted, fontSize: 11, fontWeight: '600' },
  actionsRow: { gap: 10, marginBottom: 18 },
  primaryCta: {
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(167,139,250,0.42)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaPressed: { opacity: 0.88 },
  primaryCtaText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  secondaryCta: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.42)',
    backgroundColor: 'rgba(167,139,250,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryCtaText: { color: '#DDD6FE', fontSize: 14, fontWeight: '700' },
  section: { marginTop: 4 },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: COLORS.white },
  linkText: { fontSize: 12, fontWeight: '700', color: '#C4B5FD' },
  emptyCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingVertical: 20,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  emptySub: { color: COLORS.muted, fontSize: 12, textAlign: 'center' },
  list: { gap: 10 },
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  cardPressed: { opacity: 0.92 },
  statusBar: { width: 4 },
  cardBody: { flex: 1, padding: 12 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  orderId: { fontSize: 14, fontWeight: '700', color: COLORS.white },
  orderDate: { fontSize: 12, color: COLORS.muted },
  customerHint: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.72)',
    fontWeight: '600',
    marginBottom: 6,
  },
  chip: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  chipText: { fontSize: 11, fontWeight: '700' },
  center: { alignItems: 'center', gap: 8, marginBottom: 8 },
  mutedText: { color: COLORS.muted, fontSize: 13 },
  errorText: { color: '#F87171', fontSize: 13, marginBottom: 10 },
});
