import React from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RegisteredUser } from '../services/customerService';
import HomeScreen from './HomeScreen';
import CustomerOrdersScreen from './CustomerOrdersScreen';
import CreateOrderScreen from './CreateOrderScreen';
import OrderDetailScreen from './OrderDetailScreen';
import ProfileScreen from './ProfileScreen';
import CustomerNotificationsScreen from './CustomerNotificationsScreen';
import InfoScreen from './InfoScreen';
import type { CustomerTabId } from './customerTabs';
import CommonToast, { CommonToastType } from '../components/CommonToast';
import {
  bindPushHandlers,
  getInitialPushNotification,
  setupPushForCustomer,
} from '../services/pushNotificationService';
import { listNotifications } from '../services/notificationService';

type Props = {
  user: RegisteredUser;
  accessToken: string | null;
  onLogout: () => void;
};

const TABS = [
  {
    id: 'home' as const,
    label: 'Home',
    iconActive: 'home' as const,
    iconInactive: 'home-outline' as const,
  },
  {
    id: 'orders' as const,
    label: 'Orders',
    iconActive: 'receipt' as const,
    iconInactive: 'receipt-outline' as const,
  },
  {
    id: 'createOrder' as const,
    label: 'New',
    iconActive: 'add-circle' as const,
    iconInactive: 'add-circle-outline' as const,
  },
  {
    id: 'notifications' as const,
    label: 'Alerts',
    iconActive: 'notifications' as const,
    iconInactive: 'notifications-outline' as const,
  },
  {
    id: 'info' as const,
    label: 'Info',
    iconActive: 'information-circle' as const,
    iconInactive: 'information-circle-outline' as const,
  },
  {
    id: 'profile' as const,
    label: 'Profile',
    iconActive: 'person' as const,
    iconInactive: 'person-outline' as const,
  },
] satisfies readonly {
  id: CustomerTabId;
  label: string;
  iconActive: string;
  iconInactive: string;
}[];

export default function CustomerShell({ user, accessToken, onLogout }: Props) {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = React.useState<CustomerTabId>('home');
  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>(null);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [toast, setToast] = React.useState<{ type: CommonToastType; message: string } | null>(null);

  const openOrderDetail = React.useCallback((orderId: string) => {
    setSelectedOrderId(orderId);
    setActiveTab('orderDetail');
  }, []);

  const refreshUnreadCount = React.useCallback(async () => {
    if (!accessToken) {
      setUnreadCount(0);
      return;
    }
    try {
      const data = await listNotifications(accessToken);
      const count = (data.notifications || []).filter(item => !item.isRead).length;
      setUnreadCount(count);
    } catch {
      // Ignore transient failures for badge fetch.
    }
  }, [accessToken]);

  React.useEffect(() => {
    if (!accessToken) return;
    let isMounted = true;
    setupPushForCustomer(accessToken).catch(error => {
      console.error('[CustomerShell] setupPushForCustomer failed', error);
    });
    const unbind = bindPushHandlers(accessToken, {
      onForegroundMessage: remoteMessage => {
        const title = remoteMessage.notification?.title || 'New order update';
        setToast({ type: 'success', message: title });
        refreshUnreadCount();
      },
      onNotificationOpened: remoteMessage => {
        const orderId = String(remoteMessage.data?.orderId || '').trim();
        if (orderId) openOrderDetail(orderId);
      },
    });
    getInitialPushNotification()
      .then(initialNotification => {
        if (!isMounted || !initialNotification) return;
        const orderId = String(initialNotification.data?.orderId || '').trim();
        if (orderId) openOrderDetail(orderId);
      })
      .catch(error => {
        console.error('[CustomerShell] getInitialPushNotification failed', error);
      });

    refreshUnreadCount();
    const appStateSub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') refreshUnreadCount();
    });
    return () => {
      isMounted = false;
      unbind();
      appStateSub.remove();
    };
  }, [accessToken, openOrderDetail, refreshUnreadCount]);

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        {activeTab === 'home' ? (
          <HomeScreen
            user={user}
            accessToken={accessToken}
            onProfilePress={() => setActiveTab('profile')}
            onCreateOrderPress={() => setActiveTab('createOrder')}
            onOrdersPress={() => setActiveTab('orders')}
            onOrderDetailPress={openOrderDetail}
          />
        ) : null}
        {activeTab === 'orders' ? (
          <CustomerOrdersScreen
            accessToken={accessToken}
            onCreateOrderPress={() => setActiveTab('createOrder')}
            onOrderPress={openOrderDetail}
          />
        ) : null}
        {activeTab === 'orderDetail' && selectedOrderId ? (
          <OrderDetailScreen
            orderId={selectedOrderId}
            accessToken={accessToken}
            onBack={() => setActiveTab('orders')}
          />
        ) : null}
        {activeTab === 'createOrder' ? (
          <CreateOrderScreen
            user={user}
            accessToken={accessToken}
            mode="customer"
            onCreated={() => setActiveTab('orders')}
          />
        ) : null}
        {activeTab === 'notifications' ? (
          <CustomerNotificationsScreen
            accessToken={accessToken}
            onOpenOrder={openOrderDetail}
            onUnreadCountChange={setUnreadCount}
          />
        ) : null}
        {activeTab === 'info' ? <InfoScreen /> : null}
        {activeTab === 'profile' ? (
          <ProfileScreen user={user} accessToken={accessToken} embedded onLogout={onLogout} />
        ) : null}
      </View>
      <View pointerEvents="box-none" style={styles.toastOverlay}>
        <CommonToast
          visible={!!toast}
          type={toast?.type || 'success'}
          message={toast?.message || ''}
          onHide={() => setToast(null)}
        />
      </View>

      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {TABS.map(tab => {
          const active = activeTab === tab.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={({ pressed }) => [styles.tabItem, pressed && styles.tabPressed]}>
              <Ionicons
                name={active ? tab.iconActive : tab.iconInactive}
                size={23}
                color={active ? COLORS.accent : COLORS.muted}
                style={styles.tabIcon}
              />
              {tab.id === 'notifications' && unreadCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : String(unreadCount)}</Text>
                </View>
              ) : null}
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const COLORS = {
  dark: '#0F1929',
  bar: '#121a28',
  border: 'rgba(255,255,255,0.08)',
  muted: 'rgba(255,255,255,0.45)',
  accent: '#4F8EF7',
  white: '#FFFFFF',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark },
  content: { flex: 1 },
  toastOverlay: {
    position: 'absolute',
    top: 56,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.bar,
    paddingTop: 8,
    paddingHorizontal: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    gap: 2,
  },
  tabPressed: { opacity: 0.75 },
  tabIcon: { marginBottom: 1 },
  badge: {
    position: 'absolute',
    top: 2,
    right: '26%',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E53935',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: COLORS.white, fontSize: 9, fontWeight: '700' },
  tabLabel: { fontSize: 9, fontWeight: '600', color: COLORS.muted, textAlign: 'center' },
  tabLabelActive: { color: COLORS.white, fontWeight: '700' },
});
