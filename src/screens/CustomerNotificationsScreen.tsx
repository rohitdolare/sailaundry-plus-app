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
import {
  AppNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService';

type Props = {
  accessToken: string | null;
  onOpenOrder: (orderId: string) => void;
  onUnreadCountChange?: (unreadCount: number) => void;
};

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

export default function CustomerNotificationsScreen({
  accessToken,
  onOpenOrder,
  onUnreadCountChange,
}: Props) {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [markingAll, setMarkingAll] = useState(false);

  const unreadCount = useMemo(() => items.filter(item => !item.isRead).length, [items]);

  const load = useCallback(async () => {
    if (!accessToken) {
      setItems([]);
      setError('Missing session. Please login again.');
      setLoading(false);
      setRefreshing(false);
      onUnreadCountChange?.(0);
      return;
    }
    setError('');
    try {
      const data = await listNotifications(accessToken);
      const notifications = data.notifications || [];
      setItems(notifications);
      onUnreadCountChange?.(notifications.filter(item => !item.isRead).length);
    } catch (e) {
      if (e instanceof ApiRequestError) setError(e.message || 'Unable to fetch notifications.');
      else setError('Network error. Pull to refresh.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken, onUnreadCountChange]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const openNotification = async (notification: AppNotification) => {
    if (!accessToken) return;
    if (!notification.isRead) {
      try {
        await markNotificationRead(notification.id, accessToken);
        setItems(prev => prev.map(item => (item.id === notification.id ? { ...item, isRead: true } : item)));
      } catch {
        // Read marking is best effort; opening notification should still continue.
      }
    }
    const orderId = String(notification.data?.orderId || '').trim();
    if (orderId) {
      onOpenOrder(orderId);
    }
  };

  const markEverythingRead = async () => {
    if (!accessToken || unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(accessToken);
      setItems(prev => prev.map(item => ({ ...item, isRead: true })));
      onUnreadCountChange?.(0);
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
        <Pressable
          onPress={markEverythingRead}
          disabled={unreadCount === 0 || markingAll}
          style={({ pressed }) => [
            styles.markAllBtn,
            (pressed || unreadCount === 0 || markingAll) && styles.markAllBtnDisabled,
          ]}>
          {markingAll ? <ActivityIndicator color={COLORS.accent} size="small" /> : null}
          <Text style={styles.markAllText}>Mark all read</Text>
        </Pressable>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
        contentContainerStyle={[styles.inner, { paddingBottom: insets.bottom + 20 }]}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={COLORS.accent} />
            <Text style={styles.muted}>Loading notifications...</Text>
          </View>
        ) : null}
        {!loading && error ? <Text style={styles.error}>{error}</Text> : null}
        {!loading && !error && items.length === 0 ? (
          <Text style={styles.muted}>No notifications yet.</Text>
        ) : null}
        {!loading && !error
          ? items.map(notification => (
              <Pressable
                key={notification.id}
                onPress={() => openNotification(notification)}
                style={({ pressed }) => [
                  styles.itemCard,
                  !notification.isRead && styles.unreadCard,
                  pressed && styles.itemCardPressed,
                ]}>
                <View style={styles.itemRow}>
                  <View style={styles.iconWrap}>
                    <Ionicons
                      name={notification.isRead ? 'notifications-outline' : 'notifications'}
                      size={16}
                      color={notification.isRead ? COLORS.muted : COLORS.accent}
                    />
                  </View>
                  <View style={styles.itemBody}>
                    <Text style={styles.itemTitle}>{notification.title || 'Notification'}</Text>
                    <Text style={styles.itemMessage}>{notification.body || ''}</Text>
                    <Text style={styles.itemTime}>{formatDate(notification.createdAt)}</Text>
                  </View>
                </View>
              </Pressable>
            ))
          : null}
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
  title: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  markAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  markAllBtnDisabled: { opacity: 0.5 },
  markAllText: { color: COLORS.accent, fontSize: 12, fontWeight: '700' },
  inner: { paddingHorizontal: 20, gap: 10 },
  center: { alignItems: 'center', gap: 8, marginTop: 10 },
  muted: { color: COLORS.muted, fontSize: 13 },
  error: { color: COLORS.error, fontSize: 13 },
  itemCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    padding: 12,
  },
  unreadCard: { borderColor: 'rgba(79,142,247,0.5)', backgroundColor: 'rgba(79,142,247,0.08)' },
  itemCardPressed: { opacity: 0.85 },
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconWrap: { marginTop: 2 },
  itemBody: { flex: 1, gap: 4 },
  itemTitle: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  itemMessage: { color: 'rgba(255,255,255,0.82)', fontSize: 12, lineHeight: 17 },
  itemTime: { color: COLORS.muted, fontSize: 11 },
});
