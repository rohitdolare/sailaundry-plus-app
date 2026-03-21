import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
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
  onOrderPress: (orderId: string) => void;
};

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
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

type StatusFilter = 'ALL' | 'CREATED' | 'DONE' | 'PAID';

export default function BranchAdminOrdersScreen({ user, accessToken, onNavigate, onOrderPress }: Props) {
  const insets = useSafeAreaInsets();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [query, setQuery] = useState('');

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
      if (e instanceof ApiRequestError) setError(e.message || 'Unable to fetch orders.');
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

  const stats = useMemo(
    () => ({
      total: sorted.length,
      created: sorted.filter(order => normalizeStatus(order.status) === 'CREATED').length,
      done: sorted.filter(order => normalizeStatus(order.status) === 'DONE').length,
      paid: sorted.filter(order => normalizeStatus(order.status) === 'PAID').length,
    }),
    [sorted],
  );

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return sorted.filter(order => {
      const statusOk = statusFilter === 'ALL' || normalizeStatus(order.status) === statusFilter;
      if (!statusOk) return false;
      if (!search) return true;
      const customer = getOrderCustomerDisplay(order);
      const haystack = [
        order.orderNumber,
        order.orderSequence ? String(order.orderSequence) : '',
        order.id,
        customer?.name,
        customer?.phone,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(search);
    });
  }, [sorted, statusFilter, query]);

  const statusOptions: Array<{ id: StatusFilter; label: string; count: number }> = [
    { id: 'ALL', label: 'All', count: stats.total },
    { id: 'CREATED', label: 'Created', count: stats.created },
    { id: 'DONE', label: 'Done', count: stats.done },
    { id: 'PAID', label: 'Paid', count: stats.paid },
  ];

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
        <View style={styles.topBlock}>
          <View style={styles.topRow}>
            <View>
              <Text style={styles.title}>All Orders</Text>
              {user.branch?.name ? <Text style={styles.branchNameText}>{user.branch.name}</Text> : null}
            </View>
            <Pressable
              onPress={() => onNavigate('addOrder')}
              style={({ pressed }) => [styles.createBtn, pressed && styles.createBtnPressed]}
              hitSlop={8}>
              <Ionicons name="add" size={16} color="#fff" />
              <Text style={styles.createBtnText}>New</Text>
            </Pressable>
          </View>

          <View style={styles.searchWrap}>
            <Ionicons name="search" size={16} color="rgba(255,255,255,0.55)" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search by order, customer, phone"
              placeholderTextColor="rgba(255,255,255,0.4)"
              style={styles.searchInput}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={16} color="rgba(255,255,255,0.45)" />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}>
            {statusOptions.map(option => {
              const active = statusFilter === option.id;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => setStatusFilter(option.id)}
                  style={[styles.filterChip, active && styles.filterChipActive]}>
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {option.label}
                  </Text>
                  <View style={[styles.filterCountPill, active && styles.filterCountPillActive]}>
                    <Text style={[styles.filterCountText, active && styles.filterCountTextActive]}>
                      {option.count}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.compactStats}>
            <Text style={styles.compactStatsText}>
              Showing {filtered.length} of {stats.total} orders
            </Text>
            {(statusFilter !== 'ALL' || query.trim().length > 0) && (
              <Pressable
                onPress={() => {
                  setStatusFilter('ALL');
                  setQuery('');
                }}>
                <Text style={styles.clearFiltersText}>Clear filters</Text>
              </Pressable>
            )}
          </View>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={COLORS.accent} />
            <Text style={styles.mutedText}>Loading branch orders...</Text>
          </View>
        ) : null}

        {!loading && error ? <Text style={styles.errorText}>{error}</Text> : null}

        {!loading && !error ? (
          <>
            {filtered.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="receipt-outline" size={22} color="rgba(255,255,255,0.45)" />
                <Text style={styles.emptyTitle}>No matching orders</Text>
                <Text style={styles.emptySub}>
                  {stats.total === 0
                    ? 'Create your first branch order to get started.'
                    : 'Try changing your filter or search text.'}
                </Text>
              </View>
            ) : (
              <View style={styles.list}>
                {filtered.map(order => {
                  const color = statusColor(order.status);
                  const totalPieces = order.items.reduce((sum, line) => sum + line.quantity, 0);
                  const customer = getOrderCustomerDisplay(order);
                  return (
                    <Pressable
                      key={order.id}
                      onPress={() => onOrderPress(order.id)}
                      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
                      <View style={[styles.statusLine, { backgroundColor: color }]} />
                      <View style={styles.cardBody}>
                        <View style={styles.cardTop}>
                          <View style={styles.orderIdentity}>
                            <Text style={styles.orderId}>
                              {order.orderNumber ||
                                (order.orderSequence ? `#${order.orderSequence}` : `#${order.id.slice(-6)}`)}
                            </Text>
                            <Text style={styles.orderDate}>{formatDate(order.createdAt)}</Text>
                          </View>
                          <View style={styles.rightTop}>
                            <Text style={styles.amountText}>
                              {order.currency} {order.totalAmount}
                            </Text>
                            <View style={[styles.chip, { backgroundColor: `${color}20` }]}>
                              <Text style={[styles.chipText, { color }]}>{order.status}</Text>
                            </View>
                          </View>
                        </View>

                        <View style={styles.cardMetaRow}>
                          <Ionicons name="person-outline" size={13} color="rgba(255,255,255,0.62)" />
                          <Text style={styles.cardMetaText} numberOfLines={1}>
                            {customer?.name || 'Walk-in customer'}
                          </Text>
                          {customer?.phone ? (
                            <Text style={styles.cardMetaTextMuted} numberOfLines={1}>
                              {customer.phone}
                            </Text>
                          ) : null}
                        </View>

                        <View style={styles.cardMetaRow}>
                          <Ionicons name="cube-outline" size={13} color="rgba(255,255,255,0.62)" />
                          <Text style={styles.cardMetaText} numberOfLines={1}>
                            {totalPieces} pcs - {order.items.length} item types
                          </Text>
                          <Text style={styles.cardMetaTextMuted}>Need: {formatDate(order.neededAt)}</Text>
                        </View>

                        <View style={styles.cardFooter}>
                          <Text style={styles.openHint}>Open for details & actions</Text>
                          <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.35)" />
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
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
  inner: { paddingHorizontal: 16, paddingTop: 10 },
  topBlock: { marginBottom: 12, gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.4,
  },
  branchNameText: { color: 'rgba(255,255,255,0.68)', fontSize: 12, fontWeight: '600', marginTop: 2 },
  createBtn: {
    height: 34,
    minWidth: 74,
    borderRadius: 10,
    backgroundColor: 'rgba(167,139,250,0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
  },
  createBtnPressed: { opacity: 0.88 },
  createBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  searchWrap: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    color: COLORS.white,
    fontSize: 13,
    paddingVertical: 0,
  },
  filterRow: { gap: 8, paddingVertical: 2 },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 32,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  filterChipActive: {
    borderColor: 'rgba(167,139,250,0.6)',
    backgroundColor: 'rgba(167,139,250,0.22)',
  },
  filterChipText: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '700' },
  filterChipTextActive: { color: COLORS.white },
  filterCountPill: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.11)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterCountPillActive: { backgroundColor: 'rgba(255,255,255,0.2)' },
  filterCountText: { color: 'rgba(255,255,255,0.75)', fontSize: 10, fontWeight: '800' },
  filterCountTextActive: { color: COLORS.white },
  compactStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compactStatsText: { color: 'rgba(255,255,255,0.58)', fontSize: 12, fontWeight: '600' },
  clearFiltersText: { color: COLORS.accent, fontSize: 12, fontWeight: '700' },
  emptyCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  emptySub: { color: COLORS.muted, fontSize: 12, textAlign: 'center' },
  errorText: { color: '#F87171', fontSize: 13, marginBottom: 10 },
  center: { alignItems: 'center', gap: 8, marginBottom: 8 },
  mutedText: { color: COLORS.muted, fontSize: 13 },
  list: { gap: 9 },
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  cardPressed: { opacity: 0.9 },
  statusLine: { width: 3 },
  cardBody: { flex: 1, paddingVertical: 10, paddingHorizontal: 10, gap: 6 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  orderIdentity: { flex: 1, paddingRight: 10 },
  rightTop: { alignItems: 'flex-end', gap: 5 },
  orderId: { fontSize: 14, fontWeight: '800', color: COLORS.white },
  orderDate: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  amountText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  chipText: { fontSize: 10, fontWeight: '700' },
  cardMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardMetaText: { color: 'rgba(255,255,255,0.82)', fontSize: 12, fontWeight: '600', flexShrink: 1 },
  cardMetaTextMuted: { color: 'rgba(255,255,255,0.56)', fontSize: 11, marginLeft: 'auto' },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  openHint: { color: 'rgba(255,255,255,0.4)', fontSize: 11, fontWeight: '600' },
});
