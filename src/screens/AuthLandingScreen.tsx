import React from 'react';
import { Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  onSignIn: () => void;
  onCreateAccount: () => void;
};

export default function AuthLandingScreen({ onSignIn, onCreateAccount }: Props) {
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
          <Image source={require('../../assets/images/sailaundry-logo.png')} style={styles.brandLogo} />
        </View>
        <Text style={styles.headline}>Laundry, your way</Text>
        <Text style={styles.tagline}>Sign in with your mobile number and password.</Text>

        <Pressable
          onPress={onSignIn}
          style={({ pressed }) => [styles.signInCta, pressed && styles.pressed]}>
          <Text style={styles.signInCtaText}>Sign in</Text>
          <Ionicons name="chevron-forward" size={22} color={COLORS.white} />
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
  brandLogo: {
    width: 240,
    height: 88,
    resizeMode: 'contain',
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
  signInCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.accent,
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  pressed: { opacity: 0.9 },
  signInCtaText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '700',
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
