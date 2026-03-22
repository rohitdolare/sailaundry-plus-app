import React from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// ── Types ───────────────────────────────────────────────────────────────────

type ContactRow = {
  icon: string;
  label: string;
  value: string;
  url: string;
};

// ── Data ────────────────────────────────────────────────────────────────────

const CONTACT_ROWS: ContactRow[] = [
  {
    icon: 'call-outline',
    label: 'Phone',
    value: '+91 98765 43210',
    url: 'tel:+919876543210',
  },
  {
    icon: 'mail-outline',
    label: 'Email',
    value: 'support@sailaundry.com',
    url: 'mailto:support@sailaundry.com',
  },
  {
    icon: 'location-outline',
    label: 'Address',
    value: '123 Clean Street, Mumbai, Maharashtra 400001',
    url: 'https://maps.google.com/?q=Mumbai',
  },
  {
    icon: 'globe-outline',
    label: 'Website',
    value: 'www.sailaundry.com',
    url: 'https://www.sailaundry.com',
  },
];

// ── Component ───────────────────────────────────────────────────────────────

export default function InfoScreen() {
  const insets = useSafeAreaInsets();

  const handlePress = (url: string) => {
    Linking.openURL(url).catch(() => {
      // Silently ignore if the URL can't be opened.
    });
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerLogoWrap}>
          <Ionicons name="shirt-outline" size={26} color={COLORS.accent} />
        </View>
        <Text style={styles.headerTitle}>Sail Laundry</Text>
        <Text style={styles.headerSub}>Your trusted laundry partner</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}>

        {/* ── About Us ── */}
        <View style={styles.sectionHeader}>
          <Ionicons name="information-circle-outline" size={18} color={COLORS.accent} />
          <Text style={styles.sectionTitle}>About Us</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.aboutIconRow}>
            <View style={styles.aboutIconBg}>
              <Ionicons name="sparkles-outline" size={22} color={COLORS.accent} />
            </View>
            <View style={styles.aboutIconBg}>
              <Ionicons name="water-outline" size={22} color={COLORS.teal} />
            </View>
            <View style={styles.aboutIconBg}>
              <Ionicons name="leaf-outline" size={22} color={COLORS.green} />
            </View>
          </View>

          <Text style={styles.aboutHeadline}>
            Professional laundry, delivered to your door.
          </Text>

          <Text style={styles.aboutBody}>
            Sail Laundry brings premium laundry and dry-cleaning services right to your
            doorstep. We handle everything — from everyday washing to delicate garments —
            so you can focus on what matters most.
          </Text>

          <View style={styles.divider} />

          <Text style={styles.aboutBody}>
            Our trained professionals use eco-friendly detergents and modern machinery to
            ensure your clothes come back fresh, clean, and perfectly pressed — every single
            time.
          </Text>

          <View style={styles.pillRow}>
            <View style={styles.pill}>
              <Ionicons name="checkmark-circle-outline" size={13} color={COLORS.green} />
              <Text style={styles.pillText}>Eco-friendly</Text>
            </View>
            <View style={styles.pill}>
              <Ionicons name="checkmark-circle-outline" size={13} color={COLORS.green} />
              <Text style={styles.pillText}>Pick-up & Drop</Text>
            </View>
            <View style={styles.pill}>
              <Ionicons name="checkmark-circle-outline" size={13} color={COLORS.green} />
              <Text style={styles.pillText}>Express service</Text>
            </View>
          </View>
        </View>

        {/* ── Contact Us ── */}
        <View style={styles.sectionHeader}>
          <Ionicons name="headset-outline" size={18} color={COLORS.accent} />
          <Text style={styles.sectionTitle}>Contact Us</Text>
        </View>

        <View style={styles.card}>
          {CONTACT_ROWS.map((row, index) => (
            <React.Fragment key={row.label}>
              <Pressable
                onPress={() => handlePress(row.url)}
                style={({ pressed }) => [styles.contactRow, pressed && styles.contactRowPressed]}>
                <View style={styles.contactIconBg}>
                  <Ionicons name={row.icon} size={18} color={COLORS.accent} />
                </View>
                <View style={styles.contactText}>
                  <Text style={styles.contactLabel}>{row.label}</Text>
                  <Text style={styles.contactValue}>{row.value}</Text>
                </View>
                <Ionicons name="chevron-forward-outline" size={16} color={COLORS.muted} />
              </Pressable>
              {index < CONTACT_ROWS.length - 1 ? <View style={styles.rowDivider} /> : null}
            </React.Fragment>
          ))}
        </View>

        {/* ── App Info ── */}
        <View style={styles.appInfoRow}>
          <Text style={styles.appInfoText}>Sail Laundry Plus</Text>
          <View style={styles.dot} />
          <Text style={styles.appInfoText}>v1.0.0</Text>
          <View style={styles.dot} />
          <Text style={styles.appInfoText}>Made with ♥ in India</Text>
        </View>
      </ScrollView>
    </View>
  );
}

// ── Colors ──────────────────────────────────────────────────────────────────

const COLORS = {
  dark: '#0F1929',
  card: '#162033',
  border: 'rgba(255,255,255,0.08)',
  muted: 'rgba(255,255,255,0.40)',
  mutedMid: 'rgba(255,255,255,0.60)',
  accent: '#4F8EF7',
  teal: '#2DD4BF',
  green: '#34D399',
  white: '#FFFFFF',
};

// ── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.dark,
  },

  // Header
  header: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  headerLogoWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(79,142,247,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: 0.3,
  },
  headerSub: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 3,
  },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 20, gap: 12 },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accent,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },

  // Card
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 4,
  },

  // About section
  aboutIconRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  aboutIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aboutHeadline: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 10,
    lineHeight: 22,
  },
  aboutBody: {
    fontSize: 13.5,
    color: COLORS.mutedMid,
    lineHeight: 21,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(52,211,153,0.10)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.20)',
  },
  pillText: {
    fontSize: 12,
    color: COLORS.green,
    fontWeight: '600',
  },

  // Contact rows
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  contactRowPressed: { opacity: 0.65 },
  contactIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(79,142,247,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactText: { flex: 1 },
  contactLabel: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 13.5,
    color: COLORS.white,
    fontWeight: '500',
  },
  rowDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginLeft: 48,
  },

  // App info footer
  appInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    paddingVertical: 4,
  },
  appInfoText: {
    fontSize: 11.5,
    color: COLORS.muted,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.muted,
  },
});
