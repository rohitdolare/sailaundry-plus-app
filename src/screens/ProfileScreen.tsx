import React from 'react';
import {
  Alert,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RegisteredUser } from '../services/customerService';

type Props = {
  user: RegisteredUser;
  /** When true, hides back (used inside bottom-tab shell). */
  embedded?: boolean;
  onBack?: () => void;
  onLogout?: () => void;
};

export default function ProfileScreen({ user, embedded, onBack, onLogout }: Props) {
  const insets = useSafeAreaInsets();

  const handleLogoutPress = () => {
    Alert.alert('Log out?', 'You will need to sign in again to continue.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: onLogout },
    ]);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      {embedded ? (
        <View style={styles.headerEmbedded}>
          <Text style={styles.headerTitle}>Profile</Text>
          <Text style={styles.headerSub}>Account & session</Text>
        </View>
      ) : (
        <View style={styles.header}>
          <Pressable onPress={onBack} hitSlop={8} style={styles.backButton}>
            <Text style={styles.backText}>←</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={styles.headerSpacer} />
        </View>
      )}

      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarLetter}>{user.name[0]?.toUpperCase() || '?'}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.phone}>+91 {user.phone}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <Pressable
          onPress={handleLogoutPress}
          style={({ pressed }) => [styles.logoutButton, pressed && styles.logoutPressed]}>
          <Text style={styles.logoutText}>Log Out</Text>
        </Pressable>
      </View>
    </View>
  );
}

const COLORS = {
  dark: '#0F1929',
  card: '#161F2E',
  cardBorder: 'rgba(255,255,255,0.07)',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.45)',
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
    marginTop: 12,
    marginBottom: 24,
  },
  headerEmbedded: {
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 24,
  },
  headerSub: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: COLORS.white,
    fontSize: 20,
    lineHeight: 22,
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 38,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(79,142,247,0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(79,142,247,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  avatarLetter: {
    color: '#4F8EF7',
    fontSize: 30,
    fontWeight: '800',
  },
  name: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  phone: {
    color: COLORS.muted,
    fontSize: 14,
  },
  section: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 16,
  },
  sectionTitle: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  logoutButton: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(229,57,53,0.45)',
    backgroundColor: 'rgba(229,57,53,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutPressed: {
    opacity: 0.75,
  },
  logoutText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '700',
  },
});
