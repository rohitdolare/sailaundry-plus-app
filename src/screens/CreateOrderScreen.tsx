import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiRequestError } from '../services/apiClient';
import { getPublicCatalog } from '../services/catalogService';
import { Branch, listBranches } from '../services/branchService';
import {
  createCustomerInline,
  CustomerListItem,
  RegisteredUser,
  searchCustomers,
} from '../services/customerService';
import { createOrder } from '../services/orderService';
import { notifyOrderCreated } from '../services/notificationService';

type OrderLine = {
  itemId: string;
  serviceTypeId: string;
  quantity: string;
  itemLabel: string;
  serviceLabel: string;
};

type Props = {
  user: RegisteredUser;
  accessToken: string | null;
  mode: 'customer' | 'branchAdmin';
  onBack?: () => void;
  onCreated?: () => void;
};

function defaultNeededAt() {
  const d = new Date();
  d.setHours(d.getHours() + 24);
  d.setMinutes(0, 0, 0);
  return d;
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

export default function CreateOrderScreen({ user, accessToken, mode, onBack, onCreated }: Props) {
  const insets = useSafeAreaInsets();
  const [branchId, setBranchId] = useState(user.branchId || '');
  const [neededAt, setNeededAt] = useState<Date>(defaultNeededAt());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [draftItemId, setDraftItemId] = useState('');
  const [draftServiceTypeId, setDraftServiceTypeId] = useState('');
  const [draftQuantity, setDraftQuantity] = useState('1');
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [loadingBranches, setLoadingBranches] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [customerQuery, setCustomerQuery] = useState('');
  const [searchingCustomers, setSearchingCustomers] = useState(false);
  const [creatingCustomer, setCreatingCustomer] = useState(false);
  const [customerOptions, setCustomerOptions] = useState<CustomerListItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [isCustomerInputFocused, setIsCustomerInputFocused] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');

  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof getPublicCatalog>> | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const selectedCustomer = useMemo(
    () => customerOptions.find(customer => customer.id === selectedCustomerId) || null,
    [customerOptions, selectedCustomerId],
  );

  React.useEffect(() => {
    let active = true;
    const load = async () => {
      setLoadingCatalog(true);
      try {
        const data = await getPublicCatalog();
        if (!active) return;
        setCatalog(data);
        const firstItem = data.items[0];
        if (firstItem) {
          setDraftItemId(firstItem.id);
          setDraftServiceTypeId(firstItem.prices[0]?.serviceTypeId || '');
        }
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof ApiRequestError ? error.message : 'Unable to load catalog right now.';
        Alert.alert('Catalog unavailable', message);
      } finally {
        if (active) setLoadingCatalog(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    let active = true;
    const loadBranchesForSelection = async () => {
      if (mode !== 'customer') return;
      if (!accessToken) return;
      setLoadingBranches(true);
      try {
        const data = await listBranches(accessToken);
        if (!active) return;
        setBranches(data.branches || []);
        if (!branchId && data.branches?.length) {
          setBranchId(data.branches[0].id);
        }
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof ApiRequestError ? error.message : 'Could not load branches for selection.';
        Alert.alert('Branch list unavailable', message);
      } finally {
        if (active) setLoadingBranches(false);
      }
    };
    loadBranchesForSelection();
    return () => {
      active = false;
    };
  }, [accessToken, mode, branchId]);

  const selectedItem = useMemo(
    () => catalog?.items.find(item => item.id === draftItemId) || null,
    [catalog, draftItemId],
  );

  const serviceOptions = selectedItem?.prices || [];

  const onDateChange = (_event: DateTimePickerEvent, picked?: Date) => {
    setShowDatePicker(false);
    if (!picked) return;
    setNeededAt(prev => {
      const next = new Date(prev);
      next.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
      return next;
    });
  };

  const onTimeChange = (_event: DateTimePickerEvent, picked?: Date) => {
    setShowTimePicker(false);
    if (!picked) return;
    setNeededAt(prev => {
      const next = new Date(prev);
      next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
      return next;
    });
  };

  const addLine = () => {
    const qty = Number(draftQuantity);
    if (!draftItemId || !draftServiceTypeId || Number.isNaN(qty) || qty <= 0) {
      Alert.alert('Invalid line item', 'Pick item, service type, and quantity greater than 0.');
      return;
    }
    setLines(prev => [
      ...prev,
      {
        itemId: draftItemId,
        serviceTypeId: draftServiceTypeId,
        quantity: String(qty),
        itemLabel: selectedItem?.name || draftItemId,
        serviceLabel:
          serviceOptions.find(option => option.serviceTypeId === draftServiceTypeId)?.serviceTypeName ||
          serviceOptions.find(option => option.serviceTypeId === draftServiceTypeId)?.serviceTypeCode ||
          draftServiceTypeId,
      },
    ]);
    setDraftQuantity('1');
  };

  const submit = async () => {
    if (!accessToken) {
      Alert.alert('Session required', 'Please sign in again to continue.');
      return;
    }
    const normalizedBranchId = branchId.trim();
    if (!normalizedBranchId) {
      Alert.alert('Branch required', 'Branch is not available for this order.');
      return;
    }
    if (lines.length === 0) {
      Alert.alert('Add items', 'Add at least one order item before creating.');
      return;
    }
    let customerIdForOrder = selectedCustomerId;
    if (mode === 'branchAdmin' && !customerIdForOrder) {
      const phone = customerQuery.trim();
      const name = newCustomerName.trim();
      const phoneDigits = phone.replace(/\D/g, '');
      if (!phone) {
        Alert.alert('Customer phone required', 'Type a customer phone number or select a customer.');
        return;
      }
      if (phoneDigits.length < 10) {
        Alert.alert('Invalid phone', 'Enter a valid customer phone number.');
        return;
      }
      if (!name) {
        Alert.alert('Customer name required', 'Enter customer name to create a new customer.');
        return;
      }
      setCreatingCustomer(true);
      try {
        const data = await createCustomerInline({ name, phone }, accessToken);
        const created = data.customer;
        customerIdForOrder = created.id;
        setSelectedCustomerId(created.id);
        setNewCustomerName(created.name || '');
        setCustomerOptions(prev => [created, ...prev.filter(c => c.id !== created.id)]);
        setCustomerQuery(created.phone || created.name || phone);
      } catch (error) {
        const message = error instanceof ApiRequestError ? error.message : 'Unable to create customer.';
        Alert.alert('Create customer failed', message);
        return;
      } finally {
        setCreatingCustomer(false);
      }
    }

    const payload = {
      branchId: normalizedBranchId,
      ...(mode === 'branchAdmin' ? { customerId: customerIdForOrder } : {}),
      neededAt: neededAt.toISOString(),
      items: lines.map(line => ({
        itemId: line.itemId,
        serviceTypeId: line.serviceTypeId,
        quantity: Number(line.quantity),
      })),
    };

    setSubmitting(true);
    try {
      const data = await createOrder(payload, accessToken);
      if (mode === 'branchAdmin' && customerIdForOrder) {
        try {
          await notifyOrderCreated({ orderId: data.order.id, customerId: customerIdForOrder }, accessToken);
        } catch (notifyError) {
          // Best effort event endpoint; order creation already succeeded.
          console.error('[CreateOrderScreen] notifyOrderCreated failed', notifyError);
        }
      }
      Alert.alert('Order created', `Order ${data.order.id} created successfully.`, [
        { text: 'OK', onPress: onCreated },
      ]);
      setLines([]);
      setDraftQuantity('1');
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Unable to create order.';
      Alert.alert('Create order failed', message);
    } finally {
      setSubmitting(false);
    }
  };

  React.useEffect(() => {
    if (mode !== 'branchAdmin') return;
    if (!accessToken) return;
    const query = customerQuery.trim();
    if (!query) {
      setCustomerOptions([]);
      setSearchingCustomers(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearchingCustomers(true);
      try {
        const data = await searchCustomers(query, accessToken);
        if (cancelled) return;
        setCustomerOptions(data.customers || []);
      } catch {
        if (cancelled) return;
        setCustomerOptions([]);
      } finally {
        if (!cancelled) setSearchingCustomers(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [accessToken, customerQuery, mode]);

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.inner, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}>
        {onBack ? (
          <Pressable onPress={onBack} style={styles.backBtn} hitSlop={12}>
            <Ionicons name="chevron-back" size={20} color={COLORS.accent} />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
        ) : null}

        <View style={styles.header}>
          <Text style={styles.title}>Create Order</Text>
          <Text style={styles.sub}>
            {mode === 'branchAdmin'
              ? 'Create a branch order with catalog items and service types.'
              : 'Create your laundry order by selecting item, service, and quantity.'}
          </Text>
        </View>

        {mode === 'customer' ? (
          <>
            <Text style={styles.label}>Select Branch</Text>
            <View style={styles.card}>
              {loadingBranches ? <ActivityIndicator color={COLORS.white} /> : null}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.row}>
                {branches.map(branch => (
                  <Pressable
                    key={branch.id}
                    onPress={() => setBranchId(branch.id)}
                    style={[styles.chip, branchId === branch.id && styles.chipActive]}>
                    <Text style={[styles.chipText, branchId === branch.id && styles.chipTextActive]}>
                      {branch.branchCode}
                    </Text>
                    <Text style={[styles.chipSubText, branchId === branch.id && styles.chipTextActive]}>
                      {branch.locality}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </>
        ) : null}

        {mode === 'branchAdmin' ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Customer</Text>
            <Text style={styles.label}>Search Existing Customer</Text>
            <TextInput
              value={customerQuery}
              onChangeText={(text) => {
                setCustomerQuery(text);
                setSelectedCustomerId('');
              }}
              onFocus={() => setIsCustomerInputFocused(true)}
              onBlur={() => setIsCustomerInputFocused(false)}
              placeholder="name or phone"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
              autoCapitalize="none"
            />
            {searchingCustomers ? (
              <View style={styles.searchStateRow}>
                <ActivityIndicator color={COLORS.white} />
                <Text style={styles.searchStateText}>Searching...</Text>
              </View>
            ) : null}
            {isCustomerInputFocused && customerQuery.trim().length > 0 ? (
              <View style={styles.dropdown}>
                {customerOptions.length === 0 ? (
                  <Text style={styles.searchStateText}>No customers found.</Text>
                ) : (
                  customerOptions.map(customer => (
                    <Pressable
                      key={customer.id}
                      onPress={() => {
                        setSelectedCustomerId(customer.id);
                        setNewCustomerName(customer.name || '');
                        setCustomerQuery(customer.phone || customer.name || '');
                        setIsCustomerInputFocused(false);
                      }}
                      style={styles.dropdownItem}>
                      <Text style={styles.dropdownName}>{customer.name || 'Unnamed'}</Text>
                      <Text style={styles.dropdownPhone}>{customer.phone || 'No phone'}</Text>
                    </Pressable>
                  ))
                )}
              </View>
            ) : null}
            {selectedCustomerId ? (
              <Text style={styles.selectedCustomerText}>
                Selected: {selectedCustomer?.name || 'Unnamed'} - {selectedCustomer?.phone || 'No phone'}
              </Text>
            ) : (
              <>
                <Text style={styles.label}>Customer Name (for new customer)</Text>
                <TextInput
                  value={newCustomerName}
                  onChangeText={setNewCustomerName}
                  placeholder="customer name"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />
              </>
            )}
          </View>
        ) : null}

        <Text style={styles.label}>Needed At</Text>
        <View style={styles.pickerRow}>
          <Pressable onPress={() => setShowDatePicker(true)} style={styles.pickerBtn}>
            <Ionicons name="calendar-outline" size={16} color={COLORS.white} />
            <Text style={styles.pickerBtnText}>{formatIndianDate(neededAt)}</Text>
          </Pressable>
          <Pressable onPress={() => setShowTimePicker(true)} style={styles.pickerBtn}>
            <Ionicons name="time-outline" size={16} color={COLORS.white} />
            <Text style={styles.pickerBtnText}>{formatIndianTime(neededAt)}</Text>
          </Pressable>
        </View>
        {showDatePicker ? (
          <DateTimePicker value={neededAt} mode="date" display="default" onChange={onDateChange} />
        ) : null}
        {showTimePicker ? (
          <DateTimePicker value={neededAt} mode="time" display="default" onChange={onTimeChange} />
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Add line item</Text>
          {loadingCatalog ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Text style={styles.label}>Item</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                {(catalog?.items || []).map(item => (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      setDraftItemId(item.id);
                      setDraftServiceTypeId(item.prices[0]?.serviceTypeId || '');
                    }}
                    style={[styles.chip, draftItemId === item.id && styles.chipActive]}>
                    <Text style={[styles.chipText, draftItemId === item.id && styles.chipTextActive]}>
                      {item.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={styles.label}>Service Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                {serviceOptions.map(option => (
                  <Pressable
                    key={option.id}
                    onPress={() => setDraftServiceTypeId(option.serviceTypeId)}
                    style={[
                      styles.chip,
                      draftServiceTypeId === option.serviceTypeId && styles.chipActive,
                    ]}>
                    <Text
                      style={[
                        styles.chipText,
                        draftServiceTypeId === option.serviceTypeId && styles.chipTextActive,
                      ]}>
                      {option.serviceTypeName || option.serviceTypeCode || option.serviceTypeId}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={styles.label}>Quantity</Text>
              <TextInput
                value={draftQuantity}
                onChangeText={setDraftQuantity}
                keyboardType="numeric"
                placeholder="1"
                placeholderTextColor={COLORS.muted}
                style={styles.input}
              />

              <Pressable onPress={addLine} style={styles.secondaryBtn}>
                <Ionicons name="add" size={18} color={COLORS.white} />
                <Text style={styles.secondaryBtnText}>Add Item</Text>
              </Pressable>
            </>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Order items ({lines.length})</Text>
          {lines.length === 0 ? (
            <Text style={styles.emptyText}>No items added yet.</Text>
          ) : (
            lines.map((line, index) => (
              <View key={`${line.itemId}-${line.serviceTypeId}-${index}`} style={styles.lineRow}>
                <View style={styles.lineInfo}>
                  <Text style={styles.lineMain}>
                    {line.itemLabel} - {line.serviceLabel}
                  </Text>
                  <Text style={styles.lineSub}>Qty: {line.quantity}</Text>
                </View>
                <Pressable
                  onPress={() => setLines(prev => prev.filter((_, i) => i !== index))}
                  hitSlop={8}>
                  <Ionicons name="trash-outline" size={18} color="#F87171" />
                </Pressable>
              </View>
            ))
          )}
        </View>

        <Pressable
          onPress={submit}
          disabled={submitting || creatingCustomer}
          style={({ pressed }) => [
            styles.submit,
            pressed && !submitting && !creatingCustomer && styles.submitPressed,
          ]}>
          {submitting || creatingCustomer ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={20} color={COLORS.white} />
              <Text style={styles.submitText}>Create Order</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const COLORS = {
  dark: '#0F1929',
  card: '#161F2E',
  border: 'rgba(255,255,255,0.11)',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.45)',
  accent: '#4F8EF7',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark },
  inner: { paddingHorizontal: 20, paddingTop: 12 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8, alignSelf: 'flex-start' },
  backText: { color: COLORS.accent, fontSize: 15, fontWeight: '600' },
  header: { marginBottom: 16 },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.white, letterSpacing: -0.4 },
  sub: { marginTop: 6, fontSize: 14, color: COLORS.muted, lineHeight: 20 },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  card: {
    marginTop: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
  },
  cardTitle: { color: COLORS.white, fontWeight: '700', fontSize: 15, marginBottom: 8 },
  pickerRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  pickerBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 7,
  },
  pickerBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
  },
  row: { gap: 8, paddingVertical: 4 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  chipActive: { backgroundColor: 'rgba(79,142,247,0.25)', borderColor: 'rgba(79,142,247,0.65)' },
  chipText: { color: COLORS.muted, fontSize: 12, fontWeight: '600' },
  chipSubText: { color: COLORS.muted, fontSize: 10, marginTop: 1 },
  chipTextActive: { color: COLORS.white },
  secondaryBtn: {
    marginTop: 10,
    height: 42,
    borderRadius: 10,
    backgroundColor: 'rgba(79,142,247,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  secondaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  searchStateRow: { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchStateText: { color: COLORS.muted, fontSize: 12, marginTop: 10 },
  dropdown: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  dropdownName: { color: COLORS.white, fontSize: 13, fontWeight: '600' },
  dropdownPhone: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  selectedCustomerText: { color: COLORS.white, fontSize: 12, marginTop: 10 },
  emptyText: { color: COLORS.muted, fontSize: 13 },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  lineInfo: { flex: 1, paddingRight: 10 },
  lineMain: { color: COLORS.white, fontSize: 13, fontWeight: '600' },
  lineSub: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  submit: {
    marginTop: 18,
    marginBottom: 10,
    height: 52,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  submitPressed: { opacity: 0.9 },
  submitText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
});
