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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiRequestError } from '../services/apiClient';
import {
  BroadcastHistoryItem,
  BroadcastNotificationType,
  listBroadcastHistory,
  sendBroadcastNotification,
} from '../services/notificationService';

type Props = {
  accessToken: string | null;
};

const TYPE_OPTIONS: { id: BroadcastNotificationType; label: string }[] = [
  { id: 'notice', label: 'Notice' },
  { id: 'leave_notice', label: 'Leave Notice' },
  { id: 'catalog_update', label: 'Catalog Update' },
  { id: 'offer', label: 'Offer' },
];

function formatDate(iso: string) {
  const value = new Date(iso);
  if (Number.isNaN(value.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(value);
}

export default function BranchAdminBroadcastScreen({ accessToken }: Props) {
  const insets = useSafeAreaInsets();
  const [type, setType] = useState<BroadcastNotificationType>('notice');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [deepLink, setDeepLink] = useState('');
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [items, setItems] = useState<BroadcastHistoryItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const canSend = useMemo(() => {
    return Boolean(title.trim() && body.trim() && accessToken && !sending);
  }, [accessToken, body, sending, title]);

  const loadHistory = useCallback(
    async (cursor?: string) => {
      if (!accessToken) {
        setHistoryError('Missing session. Please login again.');
        setItems([]);
        setNextCursor(null);
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
        return;
      }
      if (cursor) setLoadingMore(true);
      else if (refreshing) {
        // Keep pull-to-refresh indicator active.
      } else setLoading(true);
      setHistoryError('');
      try {
        const data = await listBroadcastHistory(accessToken, { cursor, limit: 20 });
        console.log("listBroadcastHistory response:", data);
        
        const fetchedItems = data.items || [];
        setItems(prev => (cursor ? [...prev, ...fetchedItems] : fetchedItems));
        setNextCursor(data.nextCursor || null);
      } catch (e) {
        if (e instanceof ApiRequestError) {
          setHistoryError(e.message || 'Unable to fetch broadcast history.');
        } else {
          setHistoryError('Network error. Pull to refresh.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [accessToken, refreshing],
  );

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const onSend = async () => {
    if (!accessToken) {
      setFormError('Missing session. Please login again.');
      return;
    }
    const normalizedTitle = title.trim();
    const normalizedBody = body.trim();
    const normalizedDeepLink = deepLink.trim();
    if (!normalizedTitle || !normalizedBody) {
      setFormError('Title and message are required.');
      return;
    }
    setFormError('');
    setSuccessMessage('');
    setSending(true);
    try {
      const created = await sendBroadcastNotification(
        {
          type,
          title: normalizedTitle,
          body: normalizedBody,
          deepLink: normalizedDeepLink || null,
        },
        accessToken,
      );
      setItems(prev => [created, ...prev]);
      setTitle('');
      setBody('');
      setDeepLink('');
      setSuccessMessage('Broadcast sent to all users.');
    } catch (e) {
      if (e instanceof ApiRequestError) setFormError(e.message || 'Unable to send broadcast.');
      else setFormError('Network error. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadHistory();
            }}
            tintColor={COLORS.accent}
          />
        }
        contentContainerStyle={[styles.inner, { paddingBottom: insets.bottom + 24 }]}>
        <Text style={styles.screenTitle}>Broadcast Notification</Text>
        <Text style={styles.screenSub}>Send one message to all customers from your branch/admin role.</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Type</Text>
          <View style={styles.typeWrap}>
            {TYPE_OPTIONS.map(option => {
              const active = option.id === type;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => setType(option.id)}
                  style={({ pressed }) => [
                    styles.typeChip,
                    active && styles.typeChipActive,
                    pressed && styles.typeChipPressed,
                  ]}>
                  <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Title</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Enter notification title"
            placeholderTextColor={COLORS.muted}
            style={styles.input}
            maxLength={120}
          />

          <Text style={styles.label}>Message</Text>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="Enter broadcast message"
            placeholderTextColor={COLORS.muted}
            style={[styles.input, styles.messageInput]}
            multiline
            textAlignVertical="top"
            maxLength={500}
          />

          <Text style={styles.label}>Deep Link (optional)</Text>
          <TextInput
            value={deepLink}
            onChangeText={setDeepLink}
            placeholder="Example: app://orders"
            placeholderTextColor={COLORS.muted}
            style={styles.input}
            autoCapitalize="none"
          />

          {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
          {successMessage ? <Text style={styles.successText}>{successMessage}</Text> : null}

          <Pressable
            disabled={!canSend}
            onPress={onSend}
            style={({ pressed }) => [
              styles.sendButton,
              (!canSend || pressed) && styles.sendButtonPressed,
            ]}>
            {sending ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.sendButtonText}>Send Broadcast</Text>}
          </Pressable>
        </View>

        <View style={styles.historyHead}>
          <Text style={styles.historyTitle}>Broadcast History</Text>
        </View>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={COLORS.accent} />
            <Text style={styles.mutedText}>Loading history...</Text>
          </View>
        ) : null}
        {!loading && historyError ? <Text style={styles.errorText}>{historyError}</Text> : null}
        {!loading && !historyError && items.length === 0 ? (
          <Text style={styles.mutedText}>No broadcast messages yet.</Text>
        ) : null}

        {!loading && !historyError
          ? items.map((item, index) => (
              <View
                key={`${String(item.id || 'broadcast')}:${String(item.createdAt || '')}:${index}`}
                style={styles.historyCard}>
                <View style={styles.historyTop}>
                  <Text style={styles.historyType}>{String(item.type || '').replace(/_/g, ' ').toUpperCase()}</Text>
                  <Text style={styles.historyDate}>{formatDate(item.createdAt)}</Text>
                </View>
                <Text style={styles.historyItemTitle}>{item.title || 'Broadcast'}</Text>
                <Text style={styles.historyItemBody}>{item.body || ''}</Text>
                {item.deepLink ? <Text style={styles.historyLink}>Deep link: {item.deepLink}</Text> : null}
              </View>
            ))
          : null}
        {!loading && !historyError && nextCursor ? (
          <Pressable
            onPress={() => loadHistory(nextCursor)}
            disabled={loadingMore}
            style={({ pressed }) => [styles.loadMoreBtn, (pressed || loadingMore) && styles.loadMoreBtnPressed]}>
            {loadingMore ? <ActivityIndicator color={COLORS.accent} /> : <Text style={styles.loadMoreText}>Load more</Text>}
          </Pressable>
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
  accent: '#A78BFA',
  error: '#F87171',
  success: '#34D399',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark },
  inner: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  screenTitle: { color: COLORS.white, fontSize: 20, fontWeight: '800' },
  screenSub: { color: COLORS.muted, fontSize: 12, lineHeight: 18 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 8,
  },
  label: { color: COLORS.white, fontSize: 12, fontWeight: '700', marginTop: 4 },
  typeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  typeChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  typeChipActive: {
    borderColor: 'rgba(167,139,250,0.75)',
    backgroundColor: 'rgba(167,139,250,0.2)',
  },
  typeChipPressed: { opacity: 0.85 },
  typeChipText: { color: COLORS.muted, fontSize: 11, fontWeight: '700' },
  typeChipTextActive: { color: '#E9D5FF' },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.02)',
    color: COLORS.white,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 13,
  },
  messageInput: { minHeight: 84 },
  sendButton: {
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  sendButtonPressed: { opacity: 0.75 },
  sendButtonText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  errorText: { color: COLORS.error, fontSize: 12, fontWeight: '600' },
  successText: { color: COLORS.success, fontSize: 12, fontWeight: '600' },
  historyHead: { marginTop: 4 },
  historyTitle: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  center: { alignItems: 'center', gap: 8, paddingVertical: 8 },
  mutedText: { color: COLORS.muted, fontSize: 12 },
  historyCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    padding: 12,
    gap: 5,
  },
  historyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  historyType: { color: '#C4B5FD', fontSize: 10, fontWeight: '700' },
  historyDate: { color: COLORS.muted, fontSize: 11 },
  historyItemTitle: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  historyItemBody: { color: 'rgba(255,255,255,0.84)', fontSize: 12, lineHeight: 17 },
  historyLink: { color: '#C4B5FD', fontSize: 11, marginTop: 2 },
  loadMoreBtn: {
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.45)',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  loadMoreBtnPressed: { opacity: 0.75 },
  loadMoreText: { color: '#C4B5FD', fontSize: 12, fontWeight: '700' },
});
