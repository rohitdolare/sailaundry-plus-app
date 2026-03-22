import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiRequestError } from '../services/apiClient';
import { Branch, listBranches } from '../services/branchService';
import { Order, deleteOrder, getOrderCustomerDisplay, listOrders, updateOrder } from '../services/orderService';
import CommonToast, { CommonToastType } from '../components/CommonToast';

type Props = {
  accessToken: string | null;
  onBack?: () => void;
  onCreateOrderPress?: () => void;
  onOrderPress?: (orderId: string) => void;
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

export default function CustomerOrdersScreen({
  accessToken,
  onBack,
  onCreateOrderPress,
  onOrderPress,
}: Props) {
  const insets = useSafeAreaInsets();
  const [orders, setOrders] = useState<Order[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [editingNeededAt, setEditingNeededAt] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: CommonToastType; message: string } | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) {
      setError('Missing session. Please login again.');
      setOrders([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setError('');
    try {
      const [ordersData, branchesData] = await Promise.all([
        listOrders(accessToken),
        listBranches(accessToken),
      ]);
      setOrders(ordersData.orders || []);
      setBranches(branchesData.branches || []);
    } catch (e) {
      if (e instanceof ApiRequestError) setError(e.message || 'Unable to fetch orders.');
      else setError('Network error. Pull to refresh.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const sorted = useMemo(
    () =>
      [...orders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [orders],
  );

  const branchNameById = useMemo(() => {
    const out: Record<string, string> = {};
    for (const branch of branches) {
      const label = [branch.branchCode, branch.locality].filter(Boolean).join(' - ');
      out[branch.id] = label || branch.id;
    }
    return out;
  }, [branches]);

  const showToast = useCallback(
    (type: CommonToastType, message: string) => {
      setToast({ type, message });
    },
    [],
  );

  const startEdit = (order: Order) => {
    setEditingOrderId(order.id);
    const asDate = new Date(order.neededAt);
    setEditingNeededAt(Number.isNaN(asDate.getTime()) ? new Date() : asDate);
  };

  const cancelEdit = () => {
    setEditingOrderId(null);
    setEditingNeededAt(null);
    setShowDatePicker(false);
    setShowTimePicker(false);
  };

  const onDateChange = (_event: DateTimePickerEvent, picked?: Date) => {
    setShowDatePicker(false);
    if (!picked || !editingNeededAt) return;
    const next = new Date(editingNeededAt);
    next.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
    setEditingNeededAt(next);
  };

  const onTimeChange = (_event: DateTimePickerEvent, picked?: Date) => {
    setShowTimePicker(false);
    if (!picked || !editingNeededAt) return;
    const next = new Date(editingNeededAt);
    next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
    setEditingNeededAt(next);
  };

  const saveEdit = useCallback(async () => {
    if (!editingOrderId || !editingNeededAt || !accessToken) return;
    setUpdatingOrderId(editingOrderId);
    try {
      await updateOrder(editingOrderId, { neededAt: editingNeededAt.toISOString() }, accessToken);
      cancelEdit();
      load();
      showToast('success', 'Order updated successfully');
    } catch (e) {
      const message = e instanceof ApiRequestError ? e.message : 'Unable to update order.';
      showToast('error', message);
    } finally {
      setUpdatingOrderId(null);
    }
  }, [editingOrderId, editingNeededAt, accessToken, load, showToast]);

  const handleDelete = useCallback((order: Order) => {
    if (!accessToken) return;
    Alert.alert(
      'Delete order?',
      `This will permanently delete ${order.orderNumber || order.id}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeletingOrderId(order.id);
              await deleteOrder(order.id, accessToken);
              load();
              showToast('success', 'Order deleted successfully');
            } catch (e) {
              const message = e instanceof ApiRequestError ? e.message : 'Unable to delete order.';
              showToast('error', message);
            } finally {
              setDeletingOrderId(null);
            }
          },
        },
      ],
    );
  }, [accessToken, load, showToast]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <View style={styles.header}>
        {onBack ? (
          <Pressable onPress={onBack} hitSlop={10} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={20} color={COLORS.accent} />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
        ) : (
          <View />
        )}
        <Text style={styles.title}>My Orders</Text>
        <View style={{ width: 60 }} />
      </View>
      <View pointerEvents="box-none" style={styles.toastOverlay}>
        <CommonToast
          visible={!!toast}
          type={toast?.type || 'success'}
          message={toast?.message || ''}
          onHide={() => setToast(null)}
        />
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
        contentContainerStyle={[styles.inner, { paddingBottom: insets.bottom + 96 }]}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={COLORS.accent} />
            <Text style={styles.muted}>Loading orders...</Text>
          </View>
        ) : null}

        {!loading && error ? <Text style={styles.error}>{error}</Text> : null}

        {!loading && !error && sorted.length === 0 ? (
          <Text style={styles.muted}>No orders yet. Create your first order from Home.</Text>
        ) : null}

        {!loading && !error
          ? sorted.map(order => {
              const color = statusColor(order.status);
              const customer = getOrderCustomerDisplay(order);
              return (
                <View key={order.id} style={styles.card}>
                  <View style={[styles.statusBar, { backgroundColor: color }]} />
                  <View style={styles.cardBody}>
                    <Pressable
                      onPress={() => onOrderPress?.(order.id)}
                      style={({ pressed }) => [pressed && styles.cardPressed]}
                      disabled={!onOrderPress}>
                      <View style={styles.row}>
                        <Text style={styles.orderId}>
                          {order.orderNumber || (order.orderSequence ? `#${order.orderSequence}` : `#${order.id.slice(-6)}`)}
                        </Text>
                        <Text style={styles.date}>{formatDate(order.createdAt)}</Text>
                      </View>
                      {order.orderSequence ? (
                        <Text style={styles.sequenceText}>Sequence: {order.orderSequence}</Text>
                      ) : null}
                      <Text style={styles.branch}>
                        Branch: {branchNameById[order.branchId] || order.branchId}
                      </Text>
                      {customer ? (
                        <View style={styles.customerRow}>
                          <Ionicons name="person-outline" size={13} color="rgba(255,255,255,0.55)" />
                          <Text style={styles.customerText} numberOfLines={1}>
                            {customer.name}
                            {customer.phone !== '—' ? ` · ${customer.phone}` : ''}
                          </Text>
                        </View>
                      ) : null}
                      <Text style={styles.items} numberOfLines={2}>
                        {order.items
                          .map(line => `${line.itemName || line.itemId} x ${line.quantity}`)
                          .join(', ')}
                      </Text>
                    </Pressable>
                    <View style={[styles.chip, { backgroundColor: `${color}22` }]}>
                      <Text style={[styles.chipText, { color }]}>{order.status}</Text>
                    </View>
                    {order.status === 'CREATED' ? (
                      <View style={styles.actionRow}>
                        <Pressable
                          onPress={() => startEdit(order)}
                          disabled={updatingOrderId === order.id || deletingOrderId === order.id}
                          style={({ pressed }) => [styles.actionBtn, pressed && styles.actionBtnPressed]}>
                          <Ionicons name="create-outline" size={14} color={COLORS.accent} />
                          <Text style={styles.actionBtnText}>Edit</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => handleDelete(order)}
                          disabled={updatingOrderId === order.id || deletingOrderId === order.id}
                          style={({ pressed }) => [styles.deleteBtn, pressed && styles.actionBtnPressed]}>
                          {deletingOrderId === order.id ? (
                            <ActivityIndicator size="small" color="#F87171" />
                          ) : (
                            <>
                              <Ionicons name="trash-outline" size={14} color="#F87171" />
                              <Text style={styles.deleteBtnText}>Delete</Text>
                            </>
                          )}
                        </Pressable>
                      </View>
                    ) : null}
                    {editingOrderId === order.id && editingNeededAt ? (
                      <View style={styles.editorCard}>
                        <Text style={styles.editorTitle}>Edit needed time</Text>
                        <View style={styles.editorPickerRow}>
                          <Pressable onPress={() => setShowDatePicker(true)} style={styles.editorPickerBtn}>
                            <Ionicons name="calendar-outline" size={14} color={COLORS.white} />
                            <Text style={styles.editorPickerText}>{formatDate(editingNeededAt.toISOString()).split(',')[0]}</Text>
                          </Pressable>
                          <Pressable onPress={() => setShowTimePicker(true)} style={styles.editorPickerBtn}>
                            <Ionicons name="time-outline" size={14} color={COLORS.white} />
                            <Text style={styles.editorPickerText}>
                              {new Intl.DateTimeFormat('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: false,
                              }).format(editingNeededAt)}
                            </Text>
                          </Pressable>
                        </View>
                        <View style={styles.editorActionRow}>
                          <Pressable onPress={cancelEdit} style={styles.editorCancelBtn}>
                            <Text style={styles.editorCancelText}>Cancel</Text>
                          </Pressable>
                          <Pressable
                            onPress={saveEdit}
                            disabled={updatingOrderId === order.id}
                            style={({ pressed }) => [
                              styles.editorSaveBtn,
                              (pressed || updatingOrderId === order.id) && styles.actionBtnPressed,
                            ]}>
                            {updatingOrderId === order.id ? (
                              <ActivityIndicator size="small" color={COLORS.white} />
                            ) : (
                              <Text style={styles.editorSaveText}>Save</Text>
                            )}
                          </Pressable>
                        </View>
                        {showDatePicker ? (
                          <DateTimePicker
                            value={editingNeededAt}
                            mode="date"
                            display="default"
                            onChange={onDateChange}
                          />
                        ) : null}
                        {showTimePicker ? (
                          <DateTimePicker
                            value={editingNeededAt}
                            mode="time"
                            display="default"
                            onChange={onTimeChange}
                          />
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })
          : null}
      </ScrollView>

      <Pressable
        onPress={onCreateOrderPress}
        style={({ pressed }) => [
          styles.fab,
          { bottom: insets.bottom + 24 },
          pressed && styles.fabPressed,
        ]}
        hitSlop={4}>
        <Ionicons name="add" size={22} color={COLORS.white} />
        <Text style={styles.fabText}>New Order</Text>
      </Pressable>
    </View>
  );
}

const COLORS = {
  dark: '#0F1929',
  card: '#161F2E',
  border: 'rgba(255,255,255,0.08)',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.52)',
  accent: '#4F8EF7',
  error: '#E53935',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark },
  toastOverlay: {
    position: 'absolute',
    top: 56,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 10,
    paddingTop: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, width: 60 },
  backText: { color: COLORS.accent, fontWeight: '600' },
  title: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  fab: {
    position: 'absolute',
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 32,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  },
  fabPressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  fabText: { color: COLORS.white, fontSize: 15, fontWeight: '700', letterSpacing: 0.2 },
  inner: { paddingHorizontal: 20, gap: 10 },
  center: { alignItems: 'center', gap: 8, marginTop: 10 },
  muted: { color: COLORS.muted, fontSize: 13 },
  error: { color: COLORS.error, fontSize: 13 },
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  statusBar: { width: 4 },
  cardBody: { flex: 1, padding: 12, gap: 5 },
  cardPressed: { opacity: 0.85 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  date: { color: COLORS.muted, fontSize: 11 },
  sequenceText: { color: 'rgba(255,255,255,0.62)', fontSize: 11, marginTop: -2 },
  branch: { color: COLORS.muted, fontSize: 12 },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  customerText: { flex: 1, color: 'rgba(255,255,255,0.78)', fontSize: 12, fontWeight: '600' },
  items: { color: 'rgba(255,255,255,0.8)', fontSize: 12, lineHeight: 17 },
  chip: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  chipText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.45)',
    backgroundColor: 'rgba(79,142,247,0.12)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.4)',
    backgroundColor: 'rgba(248,113,113,0.12)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    minWidth: 74,
    justifyContent: 'center',
  },
  actionBtnPressed: { opacity: 0.8 },
  actionBtnText: { color: COLORS.accent, fontSize: 12, fontWeight: '700' },
  deleteBtnText: { color: '#F87171', fontSize: 12, fontWeight: '700' },
  editorCard: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 10,
    gap: 8,
  },
  editorTitle: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  editorPickerRow: { flexDirection: 'row', gap: 8 },
  editorPickerBtn: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  editorPickerText: { color: COLORS.white, fontSize: 12, fontWeight: '600' },
  editorActionRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  editorCancelBtn: {
    height: 34,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  editorSaveBtn: {
    height: 34,
    borderRadius: 7,
    backgroundColor: 'rgba(79,142,247,0.8)',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  editorCancelText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' },
  editorSaveText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
});
