import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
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
import { RegisteredUser } from '../services/customerService';
import { listOrders, Order, OrderItem } from '../services/orderService';
import { getPublicCatalog, PublicCatalogItem } from '../services/catalogService';

type Props = {
  user: RegisteredUser;
  accessToken: string | null;
  onProfilePress?: () => void;
  onCreateOrderPress?: () => void;
  onOrdersPress?: () => void;
  onOrderDetailPress?: (orderId: string) => void;
};

// ── Helpers ────────────────────────────────────────────────────────────────

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function getStatusColor(status: string): string {
  switch (status.toUpperCase()) {
    case 'DONE': return '#34D399';
    case 'PAID': return '#4F8EF7';
    case 'CREATED': return '#FB923C';
    default: return '#A78BFA';
  }
}

function getStatusIcon(status: string): string {
  switch (status.toUpperCase()) {
    case 'DONE': return 'checkmark-circle-outline';
    case 'PAID': return 'card-outline';
    case 'CREATED': return 'time-outline';
    default: return 'sync-outline';
  }
}

function getStatusLabel(status: string): string {
  switch (status.toUpperCase()) {
    case 'CREATED': return 'PENDING';
    case 'DONE': return 'COMPLETED';
    case 'PAID': return 'PAID';
    default: return status.toUpperCase();
  }
}

function formatOrderLabel(items: OrderItem[]): string {
  if (!items || items.length === 0) return 'No items';
  const visible = items.slice(0, 2).map(i => `${i.itemName || 'Item'} × ${i.quantity}`).join(', ');
  return items.length > 2 ? `${visible} +${items.length - 2} more` : visible;
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

function formatCurrency(amount: number): string {
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}k`;
  return `₹${Math.round(amount)}`;
}

function getItemIcon(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('shirt') || n.includes('kurta') || n.includes('top')) return 'shirt-outline';
  if (n.includes('pant') || n.includes('trouser') || n.includes('jean')) return 'body-outline';
  if (n.includes('blanket') || n.includes('quilt') || n.includes('duvet') || n.includes('bedsheet')) return 'layers-outline';
  if (n.includes('curtain') || n.includes('drape')) return 'grid-outline';
  if (n.includes('suit') || n.includes('blazer') || n.includes('jacket')) return 'man-outline';
  if (n.includes('saree') || n.includes('dress') || n.includes('skirt') || n.includes('lehenga')) return 'woman-outline';
  if (n.includes('towel')) return 'water-outline';
  if (n.includes('sock') || n.includes('pillow') || n.includes('cushion')) return 'bed-outline';
  return 'cube-outline';
}

const CARD_PALETTE = [
  { color: '#4F8EF7', bg: 'rgba(79,142,247,0.1)' },
  { color: '#A78BFA', bg: 'rgba(167,139,250,0.1)' },
  { color: '#34D399', bg: 'rgba(52,211,153,0.1)' },
  { color: '#FB923C', bg: 'rgba(251,146,60,0.1)' },
];

// Maps real API status to the 4-step tracker position
function statusToStep(status: string): number {
  switch (status.toUpperCase()) {
    case 'CREATED': return 0;
    case 'DONE': return 2;
    case 'PAID': return 3;
    default: return 0;
  }
}

// ── Static data ────────────────────────────────────────────────────────────

const ORDER_STEPS = ['Placed', 'Processing', 'Completed', 'Paid'];

const QUICK_ACTIONS = [
  { icon: 'add-circle-outline', label: 'New Order', color: '#4F8EF7', bg: 'rgba(79,142,247,0.12)' },
  { icon: 'cube-outline', label: 'My Orders', color: '#A78BFA', bg: 'rgba(167,139,250,0.12)' },
  { icon: 'bicycle-outline', label: 'Pick & Drop', color: '#34D399', bg: 'rgba(52,211,153,0.12)' },
  { icon: 'card-outline', label: 'Payments', color: '#FB923C', bg: 'rgba(251,146,60,0.12)' },
];


// ── Component ──────────────────────────────────────────────────────────────

export default function HomeScreen({
  user,
  accessToken,
  onProfilePress,
  onCreateOrderPress,
  onOrdersPress,
  onOrderDetailPress,
}: Props) {
  const insets = useSafeAreaInsets();
  const firstName = user.name.split(' ')[0];

  // ── Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;
  const cardScale = useRef(new Animated.Value(0.95)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // ── Orders state
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Catalog state
  const [catalogItems, setCatalogItems] = useState<PublicCatalogItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  // ── Derived data
  const now = new Date();
  const ordersThisMonth = orders.filter(o => {
    const d = new Date(o.createdAt);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  const totalSpent = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3);
  const activeOrder = orders.find(o => o.status.toUpperCase() === 'CREATED');

  // ── Fetch catalog (public, no auth)
  useEffect(() => {
    let cancelled = false;
    getPublicCatalog()
      .then(data => { if (!cancelled) setCatalogItems(data.items || []); })
      .catch(() => { if (!cancelled) setCatalogItems([]); })
      .finally(() => { if (!cancelled) setCatalogLoading(false); });
    return () => { cancelled = true; };
  }, []);

  // ── Fetch orders
  const fetchOrders = useCallback(async (silent = false) => {
    if (!accessToken) { setLoading(false); return; }
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await listOrders(accessToken);
      setOrders(data.orders || []);
    } catch {
      setError('Could not load orders.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders(true);
  }, [fetchOrders]);

  // ── Entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 480, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.spring(cardScale, { toValue: 1, friction: 7, tension: 60, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim, cardScale]);

  // ── Pulse animation for active tracker dot
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.5, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    ).start();
  }, [pulseAnim]);

  const activeStep = activeOrder ? statusToStep(activeOrder.status) : -1;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.accent}
            colors={[COLORS.accent]}
          />
        }
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}>

        {/* ── Header ─────────────────────────────── */}
        <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View>
            <Text style={styles.greeting}>{getGreeting()},</Text>
            <Text style={styles.userName}>{firstName}</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={styles.notifButton}>
              <Ionicons name="notifications-outline" size={22} color={COLORS.white} />
              <View style={styles.notifBadge} />
            </Pressable>
            <Pressable onPress={onProfilePress} style={styles.avatarButton}>
              <Text style={styles.avatarLetter}>{firstName[0].toUpperCase()}</Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* ── Stats Strip ─────────────────────────── */}
        <Animated.View style={[styles.statsStrip, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.statItem}>
            <Ionicons name="cube-outline" size={16} color={COLORS.accent} />
            <Text style={styles.statValue}>{loading ? '—' : String(ordersThisMonth.length)}</Text>
            <Text style={styles.statLabel}>orders this month</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Ionicons name="receipt-outline" size={16} color="#A78BFA" />
            <Text style={styles.statValue}>{loading ? '—' : String(orders.length)}</Text>
            <Text style={styles.statLabel}>total orders</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Ionicons name="wallet-outline" size={16} color="#34D399" />
            <Text style={styles.statValue}>{loading ? '—' : formatCurrency(totalSpent)}</Text>
            <Text style={styles.statLabel}>total spent</Text>
          </View>
        </Animated.View>

        {/* ── Active Order Tracker ────────────────── */}
        {activeOrder ? (
          <Animated.View style={[{ transform: [{ scale: cardScale }], opacity: fadeAnim }]}>
            <Pressable
              onPress={() => onOrderDetailPress?.(activeOrder.id)}
              style={({ pressed }) => [pressed && { opacity: 0.9 }]}>
              <View style={styles.trackerCard}>
                <View style={styles.trackerCardGlow} />
                <View style={styles.trackerTopRow}>
                  <View>
                    <Text style={styles.trackerBadgeText}>ACTIVE ORDER</Text>
                    <Text style={styles.trackerId}>
                      {activeOrder.orderNumber
                        ? `#${activeOrder.orderNumber}`
                        : activeOrder.id.slice(0, 8).toUpperCase()}{' '}
                      · {activeOrder.items.length} {activeOrder.items.length === 1 ? 'item' : 'items'}
                    </Text>
                  </View>
                  <View style={styles.etaChip}>
                    <Ionicons name="calendar-outline" size={13} color={COLORS.white} />
                    <Text style={styles.etaText}>{formatDate(activeOrder.neededAt)}</Text>
                  </View>
                </View>

                {/* Progress Steps */}
                <View style={styles.stepsRow}>
                  {ORDER_STEPS.map((step, i) => {
                    const done = i < activeStep;
                    const active = i === activeStep;
                    const upcoming = i > activeStep;
                    return (
                      <React.Fragment key={i}>
                        <View style={styles.stepCol}>
                          <View style={styles.stepDotWrap}>
                            {active ? (
                              <>
                                <Animated.View style={[styles.stepPulseRing, { transform: [{ scale: pulseAnim }] }]} />
                                <View style={[styles.stepDot, styles.stepDotActive]} />
                              </>
                            ) : (
                              <View style={[styles.stepDot, done ? styles.stepDotDone : styles.stepDotUpcoming]}>
                                {done && <Ionicons name="checkmark" size={10} color={COLORS.dark} />}
                              </View>
                            )}
                          </View>
                          <Text style={[
                            styles.stepLabel,
                            active && styles.stepLabelActive,
                            upcoming && styles.stepLabelUpcoming,
                          ]}>{step}</Text>
                        </View>
                        {i < ORDER_STEPS.length - 1 && (
                          <View style={[styles.stepConnector, done && styles.stepConnectorDone]} />
                        )}
                      </React.Fragment>
                    );
                  })}
                </View>

                <View style={styles.trackerFooter}>
                  <View style={styles.liveChip}>
                    <View style={styles.liveChipDot} />
                    <Text style={styles.liveChipText}>Order in progress</Text>
                  </View>
                  <Text style={styles.trackerAmount}>{formatCurrency(activeOrder.totalAmount)}</Text>
                </View>
              </View>
            </Pressable>
          </Animated.View>
        ) : !loading ? (
          <Animated.View style={[styles.noActiveCard, { opacity: fadeAnim, transform: [{ scale: cardScale }] }]}>
            <View style={styles.noActiveCardGlow} />
            <Ionicons name="checkmark-circle-outline" size={32} color="rgba(255,255,255,0.3)" />
            <Text style={styles.noActiveTitle}>No active orders</Text>
            <Text style={styles.noActiveSub}>All your laundry is taken care of!</Text>
            <Pressable onPress={onCreateOrderPress} style={styles.noActiveCta}>
              <Text style={styles.noActiveCtaText}>Place a new order</Text>
              <Ionicons name="chevron-forward" size={15} color={COLORS.accent} />
            </Pressable>
          </Animated.View>
        ) : null}

        {/* ── Quick Actions ──────────────────────── */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            {QUICK_ACTIONS.map((action, i) => (
              <Pressable
                key={i}
                onPress={
                  action.label === 'New Order' ? onCreateOrderPress
                    : action.label === 'My Orders' ? onOrdersPress
                    : undefined
                }
                style={({ pressed }) => [
                  styles.actionCard,
                  { backgroundColor: action.bg },
                  pressed && styles.actionCardPressed,
                ]}>
                <View style={[styles.actionIconWrap, { borderColor: `${action.color}30` }]}>
                  <Ionicons name={action.icon} size={22} color={action.color} />
                </View>
                <Text style={[styles.actionLabel, { color: action.color }]}>{action.label}</Text>
                <Ionicons name="chevron-forward" size={14} color={action.color} style={{ opacity: 0.5 }} />
              </Pressable>
            ))}
          </View>
        </Animated.View>

        {/* ── Service Spotlight ──────────────────── */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Services</Text>
            <Pressable onPress={onCreateOrderPress}>
              <Text style={styles.seeAll}>Order now →</Text>
            </Pressable>
          </View>

          {catalogLoading ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.servicesScroll}>
              {[0, 1, 2, 3].map(i => (
                <View key={i} style={[styles.serviceCard, styles.serviceCardSkeleton]} />
              ))}
            </ScrollView>
          ) : catalogItems.length === 0 ? (
            <View style={styles.servicesEmptyWrap}>
              <Text style={styles.ordersEmptyText}>No services available</Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.servicesScroll}>
              {catalogItems.map((item, i) => {
                const palette = CARD_PALETTE[i % CARD_PALETTE.length];
                const minPrice = item.prices.length > 0
                  ? Math.min(...item.prices.map(p => p.amount))
                  : null;
                const tag = item.prices[0]?.serviceTypeName || item.unit;
                return (
                  <Pressable
                    key={item.id}
                    onPress={onCreateOrderPress}
                    style={({ pressed }) => [
                      styles.serviceCard,
                      { backgroundColor: palette.bg },
                      pressed && styles.actionCardPressed,
                    ]}>
                    <View style={[styles.serviceIconWrap, { borderColor: `${palette.color}35` }]}>
                      <Ionicons name={getItemIcon(item.name)} size={22} color={palette.color} />
                    </View>
                    <Text style={[styles.serviceName, { color: palette.color }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    {minPrice !== null ? (
                      <>
                        <Text style={styles.servicePrice}>₹{minPrice}</Text>
                        <Text style={styles.serviceUnit}>per {item.unit.toLowerCase()}</Text>
                      </>
                    ) : (
                      <Text style={styles.serviceUnit}>Price on request</Text>
                    )}
                    {tag ? (
                      <View style={[styles.serviceTag, { backgroundColor: `${palette.color}20` }]}>
                        <Text style={[styles.serviceTagText, { color: palette.color }]} numberOfLines={1}>
                          {tag}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </Animated.View>

        {/* ── Recent Orders ──────────────────────── */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Recent Orders</Text>
            <Pressable onPress={onOrdersPress}>
              <Text style={styles.seeAll}>See all →</Text>
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.ordersLoadingWrap}>
              <ActivityIndicator size="small" color={COLORS.accent} />
              <Text style={styles.ordersLoadingText}>Loading orders…</Text>
            </View>
          ) : error ? (
            <View style={styles.ordersEmptyWrap}>
              <Ionicons name="cloud-offline-outline" size={28} color={COLORS.mutedLow} />
              <Text style={styles.ordersEmptyText}>{error}</Text>
              <Pressable onPress={() => fetchOrders()} style={styles.retryBtn}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </Pressable>
            </View>
          ) : recentOrders.length === 0 ? (
            <View style={styles.ordersEmptyWrap}>
              <Ionicons name="cube-outline" size={28} color={COLORS.mutedLow} />
              <Text style={styles.ordersEmptyText}>No orders yet</Text>
              <Pressable onPress={onCreateOrderPress} style={styles.retryBtn}>
                <Text style={styles.retryBtnText}>Place your first order</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.ordersList}>
              {recentOrders.map(order => {
                const color = getStatusColor(order.status);
                const icon = getStatusIcon(order.status);
                return (
                  <Pressable
                    key={order.id}
                    onPress={() => onOrderDetailPress?.(order.id)}
                    style={({ pressed }) => [styles.orderCard, pressed && styles.orderCardPressed]}>
                    <View style={[styles.orderIconCol, { backgroundColor: `${color}18` }]}>
                      <Ionicons name={icon} size={20} color={color} />
                    </View>
                    <View style={styles.orderInfo}>
                      <View style={styles.orderTopRow}>
                        <Text style={styles.orderId}>
                          {order.orderNumber ? `#${order.orderNumber}` : order.id.slice(0, 8).toUpperCase()}
                        </Text>
                        <Text style={styles.orderDate}>{formatDate(order.createdAt)}</Text>
                      </View>
                      <Text style={styles.orderItems} numberOfLines={1}>
                        {formatOrderLabel(order.items)}
                      </Text>
                      <View style={[styles.statusChip, { backgroundColor: `${color}18` }]}>
                        <Text style={[styles.statusChipText, { color }]}>
                          {getStatusLabel(order.status)}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.orderRight}>
                      <Text style={styles.orderAmount}>{formatCurrency(order.totalAmount)}</Text>
                      <Ionicons name="chevron-forward" size={16} color={COLORS.mutedLow} />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </Animated.View>

        {/* ── Promo Banner ───────────────────────── */}
        <Animated.View style={{ opacity: fadeAnim }}>
          <Pressable
            onPress={onCreateOrderPress}
            style={({ pressed }) => [styles.promoBanner, pressed && styles.actionCardPressed]}>
            <View style={styles.promoLeft}>
              <View style={styles.promoIconWrap}>
                <Ionicons name="bicycle-outline" size={26} color="#34D399" />
              </View>
              <View style={styles.promoText}>
                <Text style={styles.promoTitle}>Free pick-up today!</Text>
                <Text style={styles.promoSub}>Orders above ₹299 · Tap to order now</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="rgba(52,211,153,0.5)" />
          </Pressable>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────

const COLORS = {
  dark: '#0F1929',
  card: '#161F2E',
  cardBorder: 'rgba(255,255,255,0.07)',
  accent: '#4F8EF7',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.4)',
  mutedLow: 'rgba(255,255,255,0.15)',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark },
  scroll: { paddingHorizontal: 20, paddingTop: 8 },

  // Header
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, paddingTop: 12 },
  greeting: { fontSize: 14, color: COLORS.muted, fontWeight: '500' },
  userName: { fontSize: 26, fontWeight: '800', color: COLORS.white, letterSpacing: -0.4, marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  notifButton: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: COLORS.cardBorder,
    alignItems: 'center', justifyContent: 'center',
  },
  notifBadge: {
    position: 'absolute', top: 9, right: 9, width: 8, height: 8, borderRadius: 4,
    backgroundColor: '#E53935', borderWidth: 1.5, borderColor: COLORS.dark,
  },
  avatarButton: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(79,142,247,0.2)', borderWidth: 1.5, borderColor: 'rgba(79,142,247,0.4)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarLetter: { fontSize: 17, fontWeight: '800', color: COLORS.accent },

  // Stats strip
  statsStrip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: 16, borderWidth: 1, borderColor: COLORS.cardBorder,
    paddingVertical: 14, paddingHorizontal: 12, marginBottom: 20,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 3 },
  statValue: { fontSize: 16, fontWeight: '800', color: COLORS.white, letterSpacing: -0.3 },
  statLabel: { fontSize: 10, color: COLORS.muted, fontWeight: '500', textAlign: 'center' },
  statDivider: { width: 1, height: 28, backgroundColor: COLORS.cardBorder },

  // Order tracker card
  trackerCard: {
    backgroundColor: COLORS.accent, borderRadius: 24, padding: 20, marginBottom: 28, overflow: 'hidden',
  },
  trackerCardGlow: {
    position: 'absolute', width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.07)', top: -80, right: -50,
  },
  trackerTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  trackerBadgeText: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.65)', letterSpacing: 1.2, marginBottom: 4 },
  trackerId: { fontSize: 18, fontWeight: '800', color: COLORS.white, letterSpacing: -0.3 },
  etaChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
  },
  etaText: { fontSize: 12, color: COLORS.white, fontWeight: '700' },
  stepsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  stepCol: { alignItems: 'center', gap: 6, flex: 1 },
  stepDotWrap: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  stepDot: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  stepDotDone: { backgroundColor: COLORS.white },
  stepDotActive: { backgroundColor: '#7EFFA0', width: 14, height: 14, borderRadius: 7 },
  stepDotUpcoming: { backgroundColor: 'rgba(255,255,255,0.25)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)' },
  stepPulseRing: { position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(126,255,160,0.3)' },
  stepLabel: { fontSize: 9, fontWeight: '600', color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  stepLabelActive: { color: '#7EFFA0', fontWeight: '800' },
  stepLabelUpcoming: { color: 'rgba(255,255,255,0.4)' },
  stepConnector: { flex: 1, height: 2, backgroundColor: 'rgba(255,255,255,0.25)', marginBottom: 18, borderRadius: 1 },
  stepConnectorDone: { backgroundColor: 'rgba(255,255,255,0.8)' },
  trackerFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  liveChip: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, gap: 6,
  },
  liveChipDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#7EFFA0' },
  liveChipText: { fontSize: 12, color: COLORS.white, fontWeight: '600' },
  trackerAmount: { fontSize: 18, fontWeight: '800', color: 'rgba(255,255,255,0.9)' },

  // No active order card
  noActiveCard: {
    backgroundColor: COLORS.card, borderRadius: 24, padding: 24, marginBottom: 28,
    borderWidth: 1, borderColor: COLORS.cardBorder, alignItems: 'center', gap: 6, overflow: 'hidden',
  },
  noActiveCardGlow: {
    position: 'absolute', width: 160, height: 160, borderRadius: 80,
    backgroundColor: 'rgba(79,142,247,0.05)', top: -60, right: -40,
  },
  noActiveTitle: { fontSize: 16, fontWeight: '700', color: COLORS.white, marginTop: 4 },
  noActiveSub: { fontSize: 13, color: COLORS.muted, marginBottom: 8 },
  noActiveCta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  noActiveCtaText: { fontSize: 14, fontWeight: '700', color: COLORS.accent },

  // Quick actions
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.white, marginBottom: 14 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  seeAll: { fontSize: 13, color: COLORS.accent, fontWeight: '600' },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 28 },
  actionCard: {
    width: '47%', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: COLORS.cardBorder, gap: 8,
  },
  actionCardPressed: { opacity: 0.75 },
  actionIconWrap: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  actionLabel: { fontSize: 14, fontWeight: '700', flex: 1 },

  // Services
  servicesScroll: { gap: 12, paddingBottom: 4, marginBottom: 28 },
  serviceCard: { width: 130, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: COLORS.cardBorder, gap: 6 },
  serviceIconWrap: {
    width: 40, height: 40, borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 2,
  },
  serviceName: { fontSize: 14, fontWeight: '700' },
  servicePrice: { fontSize: 18, fontWeight: '800', color: COLORS.white, letterSpacing: -0.3 },
  serviceUnit: { fontSize: 10, color: COLORS.muted, fontWeight: '500' },
  serviceTag: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3, marginTop: 4 },
  serviceTagText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.2 },
  serviceCardSkeleton: {
    backgroundColor: COLORS.card, borderColor: COLORS.cardBorder, borderWidth: 1, opacity: 0.5,
  },
  servicesEmptyWrap: { paddingVertical: 20, marginBottom: 28, alignItems: 'center' },

  // Recent orders
  ordersList: { gap: 10, marginBottom: 28 },
  ordersLoadingWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 20, marginBottom: 28 },
  ordersLoadingText: { fontSize: 14, color: COLORS.muted },
  ordersEmptyWrap: { alignItems: 'center', gap: 8, paddingVertical: 24, marginBottom: 28 },
  ordersEmptyText: { fontSize: 14, color: COLORS.muted, textAlign: 'center' },
  retryBtn: { marginTop: 4 },
  retryBtnText: { fontSize: 14, color: COLORS.accent, fontWeight: '700' },
  orderCard: {
    backgroundColor: COLORS.card, borderRadius: 16, borderWidth: 1, borderColor: COLORS.cardBorder,
    flexDirection: 'row', alignItems: 'center', overflow: 'hidden',
  },
  orderCardPressed: { opacity: 0.7 },
  orderIconCol: { width: 52, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  orderInfo: { flex: 1, padding: 14, paddingLeft: 12, gap: 4 },
  orderTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: 14, fontWeight: '700', color: COLORS.white },
  orderDate: { fontSize: 12, color: COLORS.muted },
  orderItems: { fontSize: 13, color: 'rgba(255,255,255,0.55)', marginTop: 2 },
  statusChip: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, marginTop: 6 },
  statusChipText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  orderRight: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 14 },
  orderAmount: { fontSize: 13, fontWeight: '700', color: COLORS.muted },

  // Promo
  promoBanner: {
    backgroundColor: 'rgba(52,211,153,0.08)', borderRadius: 18, borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.2)', flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', padding: 16,
  },
  promoLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
  promoIconWrap: {
    width: 48, height: 48, borderRadius: 13,
    backgroundColor: 'rgba(52,211,153,0.15)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  promoText: { flex: 1, gap: 3 },
  promoTitle: { fontSize: 15, fontWeight: '700', color: '#34D399' },
  promoSub: { fontSize: 12, color: 'rgba(52,211,153,0.65)', lineHeight: 17 },
});
