import React from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  onCustomerSignIn: () => void;
  onBranchAdminSignIn: () => void;
  onCreateAccount: () => void;
};

export default function AuthLandingScreen({
  onCustomerSignIn,
  onBranchAdminSignIn,
  onCreateAccount,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollInner, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.heroGlow} />
        <View style={styles.brandRow}>
          <View style={styles.logoMark}>
            <Ionicons name="water" size={26} color={COLORS.accent} />
          </View>
          <Text style={styles.brandName}>Sailaundry Plus</Text>
        </View>
        <Text style={styles.headline}>Laundry, your way</Text>
        <Text style={styles.tagline}>Sign in as a customer or branch staff to continue.</Text>

        <Pressable
          onPress={onCustomerSignIn}
          style={({ pressed }) => [styles.card, styles.cardPrimary, pressed && styles.pressed]}>
          <View style={[styles.cardIconWrap, styles.cardIconPrimary]}>
            <Ionicons name="shirt-outline" size={26} color={COLORS.accent} />
          </View>
          <View style={styles.cardTextBlock}>
            <Text style={styles.cardTitle}>Customer</Text>
            <Text style={styles.cardSub}>Order pickup, track orders, manage your profile.</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={COLORS.muted} />
        </Pressable>

        <Pressable
          onPress={onBranchAdminSignIn}
          style={({ pressed }) => [styles.card, styles.cardSecondary, pressed && styles.pressed]}>
          <View style={[styles.cardIconWrap, styles.cardIconSecondary]}>
            <Ionicons name="storefront-outline" size={26} color="#A78BFA" />
          </View>
          <View style={styles.cardTextBlock}>
            <Text style={styles.cardTitle}>Branch admin</Text>
            <Text style={styles.cardSub}>Store login for assigned branch staff.</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={COLORS.muted} />
        </Pressable>

        <View style={styles.footer}>
          <Text style={styles.footerHint}>New to Sailaundry?</Text>
          <Pressable onPress={onCreateAccount} hitSlop={10} style={({ pressed }) => pressed && styles.pressed}>
            <Text style={styles.footerLink}>Create a customer account</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const COLORS = {
  dark: '#0F1929',
  accent: '#4F8EF7',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.5)',
  card: 'rgba(255,255,255,0.05)',
  border: 'rgba(255,255,255,0.1)',
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.dark,
  },
  scroll: { flex: 1 },
  scrollInner: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  heroGlow: {
    position: 'absolute',
    top: -40,
    right: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(79,142,247,0.12)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  logoMark: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(79,142,247,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.3,
  },
  headline: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.8,
    lineHeight: 38,
    marginBottom: 10,
  },
  tagline: {
    fontSize: 15,
    color: COLORS.muted,
    lineHeight: 22,
    marginBottom: 28,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 18,
    marginBottom: 14,
    borderWidth: 1,
    gap: 14,
  },
  cardPrimary: {
    backgroundColor: COLORS.card,
    borderColor: 'rgba(79,142,247,0.25)',
  },
  cardSecondary: {
    backgroundColor: COLORS.card,
    borderColor: 'rgba(167,139,250,0.22)',
  },
  pressed: { opacity: 0.88 },
  cardIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIconPrimary: {
    backgroundColor: 'rgba(79,142,247,0.12)',
  },
  cardIconSecondary: {
    backgroundColor: 'rgba(167,139,250,0.12)',
  },
  cardTextBlock: { flex: 1 },
  cardTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardSub: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  footer: {
    marginTop: 28,
    alignItems: 'center',
    gap: 8,
  },
  footerHint: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.38)',
  },
  footerLink: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.accent,
  },
});
