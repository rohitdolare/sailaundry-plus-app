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
import { CustomerListItem, RegisteredUser, listCustomers } from '../services/customerService';

type Props = {
  user: RegisteredUser;
  accessToken: string | null;
};

export default function BranchAdminAddCustomerScreen({ user, accessToken }: Props) {
  const insets = useSafeAreaInsets();
  const [customers, setCustomers] = useState<CustomerListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const loadCustomers = useCallback(async () => {
    if (!accessToken) {
      setError('Missing session. Please login again.');
      setCustomers([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await listCustomers(accessToken);
      setCustomers(data.customers || []);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message || 'Unable to load customers.');
      } else {
        setError('Network error. Pull to refresh.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const filteredCustomers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return customers;
    return customers.filter(customer => {
      const name = (customer.name || '').toLowerCase();
      const phone = customer.phone || '';
      return name.includes(normalized) || phone.includes(normalized);
    });
  }, [customers, query]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadCustomers();
            }}
            tintColor={COLORS.accent}
          />
        }
        contentContainerStyle={[styles.inner, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Ionicons name="people-outline" size={28} color={COLORS.accent} />
          <Text style={styles.title}>All customers</Text>
          <Text style={styles.sub}>View all customers from the customer list API.</Text>
          <Text style={styles.branchHint}>Total: {filteredCustomers.length}</Text>
        </View>

        <Text style={styles.label}>Search customer</Text>
        <TextInput
          style={styles.input}
          placeholder="Name or phone"
          placeholderTextColor={COLORS.muted}
          value={query}
          onChangeText={setQuery}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={COLORS.accent} />
            <Text style={styles.loadingText}>Loading customers...</Text>
          </View>
        ) : null}

        {!loading && filteredCustomers.length === 0 ? (
          <Text style={styles.emptyText}>No customers found.</Text>
        ) : null}

        {!loading
          ? filteredCustomers.map(customer => (
              <View key={customer.id} style={styles.customerCard}>
                <View>
                  <Text style={styles.customerName}>{customer.name || 'Unnamed customer'}</Text>
                  <Text style={styles.customerPhone}>{customer.phone || 'No phone number'}</Text>
                </View>
                <View style={styles.rolePill}>
                  <Text style={styles.roleText}>{customer.role || 'CUSTOMER'}</Text>
                </View>
              </View>
            ))
          : null}

        <Pressable
          onPress={loadCustomers}
          disabled={loading}
          style={({ pressed }) => [styles.submit, pressed && !loading && styles.submitPressed]}>
          <Ionicons name="refresh" size={18} color="#fff" />
          <Text style={styles.submitText}>Reload</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const COLORS = {
  dark: '#0F1929',
  card: '#161F2E',
  border: 'rgba(255,255,255,0.1)',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.45)',
  accent: '#A78BFA',
  danger: '#E57373',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark },
  inner: { paddingHorizontal: 24, paddingTop: 12 },
  header: { marginBottom: 24 },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 12,
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 14,
    color: COLORS.muted,
    marginTop: 8,
    lineHeight: 21,
  },
  branchHint: {
    marginTop: 10,
    fontSize: 12,
    color: 'rgba(255,255,255,0.35)',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.white,
    marginBottom: 18,
  },
  error: {
    color: COLORS.danger,
    fontSize: 14,
    marginBottom: 12,
    marginTop: -6,
  },
  submit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 54,
    borderRadius: 14,
    backgroundColor: 'rgba(167,139,250,0.45)',
    marginTop: 8,
  },
  submitPressed: { opacity: 0.9 },
  submitText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  loadingWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  loadingText: { color: COLORS.muted, fontSize: 13 },
  emptyText: { color: COLORS.muted, fontSize: 13, marginBottom: 8 },
  customerCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  customerName: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  customerPhone: { color: COLORS.muted, fontSize: 13, marginTop: 4 },
  rolePill: {
    backgroundColor: 'rgba(167,139,250,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.45)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  roleText: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
});
