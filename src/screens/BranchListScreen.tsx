import React, { useCallback, useEffect, useState } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiRequestError } from '../services/apiClient';
import { Branch, listBranches } from '../services/branchService';

type Props = {
  accessToken?: string | null;
  /** When true, hides back button (used inside bottom-tab shell). */
  embedded?: boolean;
  onBack?: () => void;
  onBranchPress?: (branch: Branch) => void;
};

export default function BranchListScreen({ accessToken, embedded, onBack, onBranchPress }: Props) {
  const insets = useSafeAreaInsets();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [listError, setListError] = useState('');

  const loadBranches = useCallback(async () => {
    if (!accessToken) {
      setListError('Missing session. Sign in again.');
      setBranches([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setListError('');
    try {
      const data = await listBranches(accessToken);
      setBranches(data.branches ?? []);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setListError(err.message || 'Could not load branches.');
      } else {
        setListError('Network error. Pull to retry.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => {
    setLoading(true);
    loadBranches();
  }, [loadBranches]);

  const onRefresh = () => {
    setRefreshing(true);
    loadBranches();
  };

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top, paddingBottom: embedded ? insets.bottom + 8 : insets.bottom + 20 },
      ]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      <View style={styles.header}>
        {embedded ? (
          <View style={styles.headerCentered}>
            <Text style={styles.headerTitle}>Branches</Text>
            <Text style={styles.headerSub}>All locations</Text>
          </View>
        ) : (
          <>
            <Pressable onPress={onBack} style={styles.backBtn}>
              <Text style={styles.backText}>← Back</Text>
            </Pressable>
            <Text style={styles.headerTitle}>All branches</Text>
            <View style={styles.headerSpacer} />
          </>
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
        contentContainerStyle={styles.scrollContent}>
        {loading && !refreshing ? (
          <View style={styles.centerRow}>
            <ActivityIndicator color={COLORS.accent} />
            <Text style={styles.mutedSmall}>Loading branches…</Text>
          </View>
        ) : null}

        {listError ? <Text style={styles.errorText}>{listError}</Text> : null}

        {!loading && !listError && branches.length === 0 ? (
          <Text style={styles.emptyText}>
            {embedded ? 'No branches yet. Open the New tab to create one.' : 'No branches yet. Create one from the home screen.'}
          </Text>
        ) : null}

        {branches.map((b, i) => (
          <Pressable
            key={b.id}
            onPress={() => onBranchPress?.(b)}
            style={({ pressed }) => [
              styles.branchRow,
              i > 0 && styles.branchRowDivider,
              pressed && styles.branchRowPressed,
            ]}>
            <View style={styles.branchRowTop}>
              <Text style={styles.branchCode}>{b.branchCode}</Text>
              <Text style={styles.branchStatus}>{b.status}</Text>
            </View>
            <Text style={styles.branchMeta} numberOfLines={2}>
              {b.locality}, {b.city} · {b.pincode}
            </Text>
            <Text style={styles.branchAddr} numberOfLines={2}>
              {b.addressLine1}
              {b.addressLine2 ? `, ${b.addressLine2}` : ''}
            </Text>
            <Text style={styles.tapHint}>Tap to manage</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const COLORS = {
  dark: '#0F1929',
  card: '#161F2E',
  cardBorder: 'rgba(255,255,255,0.08)',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.6)',
  accent: '#4F8EF7',
  danger: '#E53935',
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.dark,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    marginTop: 8,
  },
  headerCentered: {
    flex: 1,
    alignItems: 'center',
    paddingBottom: 4,
  },
  headerSub: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 2,
  },
  backBtn: { paddingVertical: 8, paddingHorizontal: 4 },
  backText: { color: COLORS.accent, fontSize: 16, fontWeight: '600' },
  headerTitle: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  headerSpacer: { width: 56 },
  scrollContent: {
    paddingBottom: 24,
  },
  centerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  mutedSmall: {
    color: COLORS.muted,
    fontSize: 13,
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    fontStyle: 'italic',
    marginBottom: 4,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    marginBottom: 8,
  },
  branchRow: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.cardBorder,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  branchRowDivider: {},
  branchRowPressed: {
    opacity: 0.85,
  },
  branchRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  branchCode: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  branchStatus: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  branchMeta: {
    color: COLORS.muted,
    fontSize: 13,
  },
  branchAddr: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    marginTop: 4,
  },
  tapHint: {
    color: COLORS.accent,
    fontSize: 11,
    marginTop: 8,
    fontWeight: '600',
  },
});
