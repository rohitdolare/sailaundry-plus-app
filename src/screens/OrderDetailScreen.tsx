import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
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
import {
  Order,
  deleteOrder,
  getOrderById,
  getOrderCustomerDisplay,
  updateOrder,
} from '../services/orderService';

type Props = {
  orderId: string;
  accessToken: string | null;
  onBack: () => void;
  /** When set, branch admin can manage status, needed date, and delete. */
  mode?: 'customer' | 'branchAdmin';
  /** Called after successful delete (e.g. navigate back to list). */
  onDeleted?: () => void;
};

function formatDateTime(iso: string) {
  const value = new Date(iso);
  if (Number.isNaN(value.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(value);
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

function getNextStatuses(status: string) {
  const normalized = normalizeStatus(status);
  if (normalized === 'CREATED') return ['DONE', 'PAID'];
  if (normalized === 'DONE') return ['PAID'];
  return [];
}

function formatIndianDate(value: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(value);
}

function formatIndianTime(value: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(value);
}

export default function OrderDetailScreen({
  orderId,
  accessToken,
  onBack,
  mode = 'customer',
  onDeleted,
}: Props) {
  const insets = useSafeAreaInsets();
  const [order, setOrder] = useState<Order | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [savingNeededAt, setSavingNeededAt] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editingNeededAt, setEditingNeededAt] = useState(false);
  const [draftNeededAt, setDraftNeededAt] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const load = useCallback(async () => {
    if (!accessToken) {
      setError('Missing session. Please login again.');
      setOrder(null);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setError('');
    try {
      const [orderRes, branchRes] = await Promise.all([
        getOrderById(orderId, accessToken),
        listBranches(accessToken),
      ]);
      setOrder(orderRes.order || null);
      setBranches(branchRes.branches || []);
    } catch (e) {
      if (e instanceof ApiRequestError) setError(e.message || 'Unable to fetch order.');
      else setError('Network error. Pull to refresh.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken, orderId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const branchNameById = useMemo(() => {
    const out: Record<string, string> = {};
    for (const branch of branches) {
      const label = [branch.branchCode, branch.locality].filter(Boolean).join(' - ');
      out[branch.id] = label || branch.id;
    }
    return out;
  }, [branches]);

  const color = statusColor(order?.status || '');
  const customer = order ? getOrderCustomerDisplay(order) : null;
  const isBranchAdmin = mode === 'branchAdmin';
  const themeAccent = isBranchAdmin ? '#A78BFA' : COLORS.accent;

  const beginEditNeededAt = useCallback(() => {
    if (!order) return;
    const asDate = new Date(order.neededAt);
    setDraftNeededAt(Number.isNaN(asDate.getTime()) ? new Date() : asDate);
    setEditingNeededAt(true);
    setShowDatePicker(false);
    setShowTimePicker(false);
  }, [order]);

  const cancelEditNeededAt = useCallback(() => {
    setEditingNeededAt(false);
    setDraftNeededAt(null);
    setShowDatePicker(false);
    setShowTimePicker(false);
  }, []);

  const onDateChange = useCallback((event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS !== 'ios') setShowDatePicker(false);
    if (event.type === 'dismissed') return;
    if (!picked) return;
    setDraftNeededAt(prev => {
      const base = prev ? new Date(prev) : new Date();
      base.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
      return base;
    });
  }, []);

  const onTimeChange = useCallback((event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS !== 'ios') setShowTimePicker(false);
    if (event.type === 'dismissed') return;
    if (!picked) return;
    setDraftNeededAt(prev => {
      const base = prev ? new Date(prev) : new Date();
      base.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
      return base;
    });
  }, []);

  const saveNeededAt = useCallback(async () => {
    if (!accessToken || !order || !draftNeededAt) return;
    setSavingNeededAt(true);
    try {
      const res = await updateOrder(order.id, { neededAt: draftNeededAt.toISOString() }, accessToken);
      setOrder(res.order);
      cancelEditNeededAt();
    } catch (e) {
      const message = e instanceof ApiRequestError ? e.message : 'Unable to update order.';
      Alert.alert('Update failed', message);
    } finally {
      setSavingNeededAt(false);
    }
  }, [accessToken, order, draftNeededAt, cancelEditNeededAt]);

  const applyStatus = useCallback(
    async (nextStatus: string) => {
      if (!accessToken || !order) return;
      setUpdatingStatus(true);
      try {
        const res = await updateOrder(
          order.id,
          { neededAt: order.neededAt, status: nextStatus },
          accessToken,
        );
        setOrder(res.order);
      } catch (e) {
        const message = e instanceof ApiRequestError ? e.message : 'Unable to update status.';
        Alert.alert('Status update failed', message);
      } finally {
        setUpdatingStatus(false);
      }
    },
    [accessToken, order],
  );

  const confirmDelete = useCallback(() => {
    if (!accessToken || !order) return;
    Alert.alert(
      'Delete order?',
      `This will permanently delete ${order.orderNumber || order.id}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteOrder(order.id, accessToken);
              onDeleted?.();
              if (!onDeleted) onBack();
            } catch (e) {
              const message = e instanceof ApiRequestError ? e.message : 'Unable to delete order.';
              Alert.alert('Delete failed', message);
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  }, [accessToken, order, onDeleted, onBack]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={10} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={20} color={themeAccent} />
          <Text style={[styles.backText, { color: themeAccent }]}>Back</Text>
        </Pressable>
        <Text style={styles.title}>Order Details</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={themeAccent} />
        }
        contentContainerStyle={[styles.inner, { paddingBottom: insets.bottom + 20 }]}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={themeAccent} />
            <Text style={styles.muted}>Loading order...</Text>
          </View>
        ) : null}

        {!loading && error ? <Text style={styles.error}>{error}</Text> : null}

        {!loading && !error && order ? (
          <>
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.orderId}>
                  {order.orderNumber ||
                    (order.orderSequence ? `#${order.orderSequence}` : `#${order.id.slice(-6)}`)}
                </Text>
                <View style={[styles.chip, { backgroundColor: `${color}22` }]}>
                  <Text style={[styles.chipText, { color }]}>{order.status}</Text>
                </View>
              </View>
              <Text style={styles.meta}>Created: {formatDateTime(order.createdAt)}</Text>
              <Text style={styles.meta}>Needed: {formatDateTime(order.neededAt)}</Text>
              <Text style={styles.meta}>
                Branch: {branchNameById[order.branchId] || order.branchId}
              </Text>
              <Text style={styles.meta}>Currency: {order.currency}</Text>
            </View>

            {isBranchAdmin ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Manage order</Text>
                <Text style={styles.actionsHint}>Update status, change needed time, or delete.</Text>
                {getNextStatuses(order.status).length > 0 ? (
                  <View style={styles.statusRow}>
                    {getNextStatuses(order.status).map(s => (
                      <Pressable
                        key={s}
                        onPress={() => applyStatus(s)}
                        disabled={updatingStatus || deleting || savingNeededAt}
                        style={({ pressed }) => [
                          styles.statusBtn,
                          { borderColor: `${themeAccent}55` },
                          pressed && !updatingStatus && styles.pressed,
                          (updatingStatus || deleting || savingNeededAt) && styles.disabled,
                        ]}>
                        {updatingStatus ? (
                          <ActivityIndicator size="small" color={COLORS.white} />
                        ) : (
                          <Text style={[styles.statusBtnText, { color: themeAccent }]}>Mark {s}</Text>
                        )}
                      </Pressable>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.meta}>No further status transitions.</Text>
                )}

                {!editingNeededAt ? (
                  <Pressable
                    onPress={beginEditNeededAt}
                    disabled={deleting || updatingStatus || savingNeededAt}
                    style={({ pressed }) => [
                      styles.secondaryBtn,
                      pressed && styles.pressed,
                      (deleting || updatingStatus || savingNeededAt) && styles.disabled,
                    ]}>
                    <Ionicons name="calendar-outline" size={16} color={COLORS.white} />
                    <Text style={styles.secondaryBtnText}>Edit needed date & time</Text>
                  </Pressable>
                ) : draftNeededAt ? (
                  <View style={styles.editBlock}>
                    <View style={styles.editPickerRow}>
                      <Pressable
                        onPress={() => setShowDatePicker(true)}
                        style={({ pressed }) => [styles.editPickerBtn, pressed && styles.pressed]}>
                        <Ionicons name="calendar-outline" size={14} color={COLORS.white} />
                        <Text style={styles.editPickerText}>{formatIndianDate(draftNeededAt)}</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setShowTimePicker(true)}
                        style={({ pressed }) => [styles.editPickerBtn, pressed && styles.pressed]}>
                        <Ionicons name="time-outline" size={14} color={COLORS.white} />
                        <Text style={styles.editPickerText}>{formatIndianTime(draftNeededAt)}</Text>
                      </Pressable>
                    </View>
                    {showDatePicker ? (
                      <DateTimePicker
                        value={draftNeededAt}
                        mode="date"
                        display="default"
                        onChange={onDateChange}
                      />
                    ) : null}
                    {showTimePicker ? (
                      <DateTimePicker
                        value={draftNeededAt}
                        mode="time"
                        display="default"
                        onChange={onTimeChange}
                      />
                    ) : null}
                    <View style={styles.editActions}>
                      <Pressable onPress={cancelEditNeededAt} style={styles.cancelBtn}>
                        <Text style={styles.cancelBtnText}>Cancel</Text>
                      </Pressable>
                      <Pressable
                        onPress={saveNeededAt}
                        disabled={savingNeededAt}
                        style={({ pressed }) => [
                          styles.saveBtn,
                          { backgroundColor: `${themeAccent}55` },
                          pressed && !savingNeededAt && styles.pressed,
                          savingNeededAt && styles.disabled,
                        ]}>
                        {savingNeededAt ? (
                          <ActivityIndicator size="small" color={COLORS.white} />
                        ) : (
                          <Text style={styles.saveBtnText}>Save</Text>
                        )}
                      </Pressable>
                    </View>
                  </View>
                ) : null}

                <Pressable
                  onPress={confirmDelete}
                  disabled={deleting || updatingStatus || savingNeededAt}
                  style={({ pressed }) => [
                    styles.deleteBtn,
                    pressed && !deleting && styles.pressed,
                    (deleting || updatingStatus || savingNeededAt) && styles.disabled,
                  ]}>
                  {deleting ? (
                    <ActivityIndicator size="small" color="#FCA5A5" />
                  ) : (
                    <>
                      <Ionicons name="trash-outline" size={16} color="#FCA5A5" />
                      <Text style={styles.deleteBtnText}>Delete order</Text>
                    </>
                  )}
                </Pressable>
              </View>
            ) : null}

            {customer ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Customer</Text>
                <View style={styles.customerDetailRow}>
                  <Ionicons name="person-outline" size={16} color={COLORS.muted} />
                  <Text style={styles.customerDetailName}>{customer.name}</Text>
                </View>
                <View style={styles.customerDetailRow}>
                  <Ionicons name="call-outline" size={16} color={COLORS.muted} />
                  <Text style={styles.customerDetailPhone}>{customer.phone}</Text>
                </View>
              </View>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Items ({order.items.length})</Text>
              {order.items.map((item, index) => (
                <View key={`${item.itemId}-${item.serviceTypeId}-${index}`} style={styles.itemRow}>
                  <View style={styles.itemMain}>
                    <Text style={styles.itemTitle}>{item.itemName || item.itemId}</Text>
                    <Text style={styles.itemSub}>
                      {item.serviceTypeName || item.serviceTypeCode || item.serviceTypeId}
                    </Text>
                  </View>
                  <View style={styles.itemRight}>
                    <Text style={styles.qty}>x{item.quantity}</Text>
                    <Text style={styles.amount}>
                      {order.currency} {item.lineTotal.toFixed(2)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Amount</Text>
              <View style={styles.amountRow}>
                <Text style={styles.muted}>Subtotal</Text>
                <Text style={styles.amountStrong}>
                  {order.currency} {order.subtotal.toFixed(2)}
                </Text>
              </View>
              <View style={styles.amountRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>
                  {order.currency} {order.totalAmount.toFixed(2)}
                </Text>
              </View>
            </View>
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
  muted: 'rgba(255,255,255,0.55)',
  accent: '#4F8EF7',
  error: '#E53935',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 10,
    paddingTop: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, width: 60 },
  backText: { fontWeight: '600' },
  title: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  headerSpacer: { width: 60 },
  inner: { paddingHorizontal: 20, gap: 10 },
  center: { alignItems: 'center', gap: 8, marginTop: 10 },
  muted: { color: COLORS.muted, fontSize: 13 },
  error: { color: COLORS.error, fontSize: 13 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 7,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  chip: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  chipText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  meta: { color: COLORS.muted, fontSize: 12 },
  customerDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  customerDetailName: { color: COLORS.white, fontSize: 14, fontWeight: '700', flex: 1 },
  customerDetailPhone: { color: COLORS.muted, fontSize: 13, fontWeight: '600', flex: 1 },
  sectionTitle: { color: COLORS.white, fontSize: 14, fontWeight: '700', marginBottom: 4 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  itemMain: { flex: 1, paddingRight: 10 },
  itemTitle: { color: COLORS.white, fontSize: 13, fontWeight: '600' },
  itemSub: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  itemRight: { alignItems: 'flex-end' },
  qty: { color: COLORS.white, fontSize: 12, fontWeight: '600' },
  amount: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  amountStrong: { color: COLORS.white, fontSize: 13, fontWeight: '600' },
  totalLabel: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  totalValue: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  actionsHint: { color: COLORS.muted, fontSize: 12, marginBottom: 8 },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  statusBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  statusBtnText: { fontSize: 12, fontWeight: '800' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    marginBottom: 10,
  },
  secondaryBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  editBlock: { gap: 10, marginBottom: 10 },
  editPickerRow: { flexDirection: 'row', gap: 8 },
  editPickerBtn: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  editPickerText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  editActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  cancelBtn: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '700' },
  saveBtn: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.45)',
    backgroundColor: 'rgba(248,113,113,0.1)',
  },
  deleteBtnText: { color: '#FCA5A5', fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.88 },
  disabled: { opacity: 0.55 },
});
