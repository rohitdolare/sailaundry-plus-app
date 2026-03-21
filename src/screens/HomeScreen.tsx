import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RegisteredUser } from '../services/customerService';

type Props = {
  user: RegisteredUser;
  onProfilePress?: () => void;
  onCreateOrderPress?: () => void;
  onOrdersPress?: () => void;
};

const QUICK_ACTIONS = [
  { icon: '🧺', label: 'New Order', color: '#4F8EF7', bg: 'rgba(79,142,247,0.12)' },
  { icon: '📦', label: 'My Orders', color: '#A78BFA', bg: 'rgba(167,139,250,0.12)' },
  { icon: '🏠', label: 'Pick & Drop', color: '#34D399', bg: 'rgba(52,211,153,0.12)' },
  { icon: '💳', label: 'Payments', color: '#FB923C', bg: 'rgba(251,146,60,0.12)' },
];

const RECENT_ORDERS = [
  { id: '#2401', label: 'Shirt × 3, Pants × 2', status: 'DELIVERED', date: 'Mar 18', color: '#34D399' },
  { id: '#2398', label: 'Blanket × 1, Kurta × 4', status: 'PROCESSING', date: 'Mar 15', color: '#4F8EF7' },
  { id: '#2391', label: 'Jeans × 2, T-Shirt × 5', status: 'PENDING', date: 'Mar 12', color: '#FB923C' },
];

export default function HomeScreen({ user, onProfilePress, onCreateOrderPress, onOrdersPress }: Props) {
  const insets = useSafeAreaInsets();
  const firstName = user.name.split(' ')[0];

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;
  const cardScale = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 480,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(cardScale, {
        toValue: 1,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}>

        {/* ── Header ─────────────────────────────── */}
        <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View>
            <Text style={styles.greeting}>Good day,</Text>
            <Text style={styles.userName}>{firstName} 👋</Text>
          </View>
          <Pressable onPress={onProfilePress} style={styles.avatarButton}>
              <Text style={styles.avatarLetter}>{firstName[0].toUpperCase()}</Text>
          </Pressable>
        </Animated.View>

        {/* ── Hero Card ──────────────────────────── */}
        <Animated.View style={[{ transform: [{ scale: cardScale }], opacity: fadeAnim }]}>
          <View style={styles.heroCard}>
            <View style={styles.heroCardGlow} />
            <Text style={styles.heroLabel}>Active Orders</Text>
            <Text style={styles.heroCount}>2</Text>
            <Text style={styles.heroSub}>1 out for delivery · 1 in progress</Text>
            <View style={styles.heroChip}>
              <View style={styles.heroChipDot} />
              <Text style={styles.heroChipText}>Live tracking available</Text>
            </View>
          </View>
        </Animated.View>

        {/* ── Quick Actions ──────────────────────── */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            {QUICK_ACTIONS.map((action, i) => (
              <Pressable
                key={i}
                onPress={
                  action.label === 'New Order'
                    ? onCreateOrderPress
                    : action.label === 'My Orders'
                      ? onOrdersPress
                      : undefined
                }
                style={({ pressed }) => [
                  styles.actionCard,
                  { backgroundColor: action.bg },
                  pressed && styles.actionCardPressed,
                ]}>
                <Text style={styles.actionIcon}>{action.icon}</Text>
                <Text style={[styles.actionLabel, { color: action.color }]}>{action.label}</Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>

        {/* ── Recent Orders ──────────────────────── */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Recent Orders</Text>
            <Pressable onPress={onOrdersPress}>
              <Text style={styles.seeAll}>See all →</Text>
            </Pressable>
          </View>

          <View style={styles.ordersList}>
            {RECENT_ORDERS.map((order, i) => (
              <Pressable
                key={i}
                style={({ pressed }) => [styles.orderCard, pressed && styles.orderCardPressed]}>
                <View style={[styles.orderStatusBar, { backgroundColor: order.color }]} />
                <View style={styles.orderInfo}>
                  <View style={styles.orderTopRow}>
                    <Text style={styles.orderId}>{order.id}</Text>
                    <Text style={styles.orderDate}>{order.date}</Text>
                  </View>
                  <Text style={styles.orderItems}>{order.label}</Text>
                  <View style={[styles.statusChip, { backgroundColor: `${order.color}18` }]}>
                    <Text style={[styles.statusChipText, { color: order.color }]}>
                      {order.status}
                    </Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        </Animated.View>

        {/* ── Promo Banner ───────────────────────── */}
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={styles.promoBanner}>
            <View style={styles.promoText}>
              <Text style={styles.promoTitle}>Free pick-up today!</Text>
              <Text style={styles.promoSub}>Orders above ₹299 get free home pick-up.</Text>
            </View>
            <Text style={styles.promoEmoji}>🛵</Text>
          </View>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

const COLORS = {
  dark: '#0F1929',
  card: '#161F2E',
  cardBorder: 'rgba(255,255,255,0.07)',
  accent: '#4F8EF7',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.4)',
  mutedLow: 'rgba(255,255,255,0.12)',
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.dark,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
    paddingTop: 12,
  },
  greeting: {
    fontSize: 14,
    color: COLORS.muted,
    fontWeight: '500',
  },
  userName: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.4,
    marginTop: 2,
  },
  avatarButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(79,142,247,0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(79,142,247,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.accent,
  },

  // Hero card
  heroCard: {
    backgroundColor: COLORS.accent,
    borderRadius: 24,
    padding: 24,
    marginBottom: 28,
    overflow: 'hidden',
  },
  heroCardGlow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -60,
    right: -40,
  },
  heroLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  heroCount: {
    fontSize: 56,
    fontWeight: '900',
    color: COLORS.white,
    lineHeight: 64,
    letterSpacing: -2,
  },
  heroSub: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.72)',
    marginTop: 4,
    marginBottom: 18,
  },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
  },
  heroChipDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#7EFFA0',
  },
  heroChipText: {
    fontSize: 12,
    color: COLORS.white,
    fontWeight: '600',
  },

  // Quick actions
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 14,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 28,
  },
  actionCard: {
    width: '47%',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 10,
  },
  actionCardPressed: {
    opacity: 0.75,
  },
  actionIcon: {
    fontSize: 28,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '700',
  },

  // Recent orders
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  seeAll: {
    fontSize: 13,
    color: COLORS.accent,
    fontWeight: '600',
  },
  ordersList: {
    gap: 10,
    marginBottom: 28,
  },
  orderCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  orderCardPressed: {
    opacity: 0.7,
  },
  orderStatusBar: {
    width: 4,
    borderRadius: 4,
  },
  orderInfo: {
    flex: 1,
    padding: 14,
    gap: 4,
  },
  orderTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderId: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
  orderDate: {
    fontSize: 12,
    color: COLORS.muted,
  },
  orderItems: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.55)',
    marginTop: 2,
  },
  statusChip: {
    alignSelf: 'flex-start',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 6,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },

  // Promo
  promoBanner: {
    backgroundColor: 'rgba(52,211,153,0.1)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.2)',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    justifyContent: 'space-between',
  },
  promoText: {
    flex: 1,
    gap: 4,
  },
  promoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#34D399',
  },
  promoSub: {
    fontSize: 12,
    color: 'rgba(52,211,153,0.7)',
    lineHeight: 17,
  },
  promoEmoji: {
    fontSize: 36,
    marginLeft: 12,
  },
});
