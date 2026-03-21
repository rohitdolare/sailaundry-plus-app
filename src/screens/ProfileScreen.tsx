import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ApiRequestError } from '../services/apiClient';
import { RegisteredUser, getMe } from '../services/customerService';

type Props = {
  user: RegisteredUser;
  accessToken?: string | null;
  /** When true, hides back (used inside bottom-tab shell). */
  embedded?: boolean;
  onBack?: () => void;
  onLogout?: () => void;
};

export default function ProfileScreen({ user, accessToken, embedded, onBack, onLogout }: Props) {
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<RegisteredUser>(user);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setProfile(user);
  }, [user]);

  const loadProfile = useCallback(async () => {
    if (!accessToken) return;
    try {
      setError('');
      const data = await getMe(accessToken);
      if (data?.user) setProfile(data.user);
    } catch (e) {
      if (e instanceof ApiRequestError) setError(e.message || 'Unable to load profile.');
      else setError('Network error. Pull to refresh.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken) return;
    setLoading(true);
    loadProfile();
  }, [accessToken, loadProfile]);

  const handleLogoutPress = () => {
    Alert.alert('Log out?', 'You will need to sign in again to continue.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: onLogout },
    ]);
  };

  const firstName = (profile.name || '').trim().split(' ')[0] || 'User';
  const roleLabel =
    profile.role === 'BRANCH_ADMIN'
      ? 'Branch Admin'
      : profile.role === 'ADMIN'
        ? 'Admin'
        : 'Customer';

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              if (!accessToken) return;
              setRefreshing(true);
              loadProfile();
            }}
            tintColor="#4F8EF7"
          />
        }
        contentContainerStyle={styles.scrollInner}
        showsVerticalScrollIndicator={false}>
        {embedded ? (
          <View style={styles.headerEmbedded}>
            <Text style={styles.headerTitle}>Your Profile</Text>
            <Text style={styles.headerSub}>Account, branch and session controls</Text>
          </View>
        ) : (
          <View style={styles.header}>
            <Pressable onPress={onBack} hitSlop={8} style={styles.backButton}>
              <Ionicons name="chevron-back" size={20} color={COLORS.white} />
            </Pressable>
            <Text style={styles.headerTitle}>Your Profile</Text>
            <View style={styles.headerSpacer} />
          </View>
        )}

        {loading ? (
          <View style={styles.loaderRow}>
            <ActivityIndicator color="#4F8EF7" />
            <Text style={styles.headerSub}>Loading profile...</Text>
          </View>
        ) : null}
        {!loading && error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <Ionicons name="sparkles-outline" size={14} color="#C4B5FD" />
            <Text style={styles.heroBadgeText}>ACCOUNT OVERVIEW</Text>
          </View>
          <View style={styles.identityRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarLetter}>{profile.name[0]?.toUpperCase() || '?'}</Text>
            </View>
            <View style={styles.identityTextWrap}>
              <Text style={styles.name}>{profile.name}</Text>
              <Text style={styles.greeting}>Hi {firstName}, manage your account from here.</Text>
            </View>
          </View>

          <View style={styles.metaGrid}>
            <View style={styles.metaPill}>
              <Ionicons name="call-outline" size={14} color="rgba(255,255,255,0.8)" />
              <Text style={styles.metaPillText}>+91 {profile.phone}</Text>
            </View>
            <View style={styles.metaPill}>
              <Ionicons name="shield-checkmark-outline" size={14} color="rgba(255,255,255,0.8)" />
              <Text style={styles.metaPillText}>{roleLabel}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Details</Text>
          <View style={styles.infoRow}>
            <View style={styles.infoLabelWrap}>
              <Ionicons name="person-outline" size={15} color={COLORS.muted} />
              <Text style={styles.infoLabel}>Full name</Text>
            </View>
            <Text style={styles.infoValue}>{profile.name}</Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.infoRow}>
            <View style={styles.infoLabelWrap}>
              <Ionicons name="call-outline" size={15} color={COLORS.muted} />
              <Text style={styles.infoLabel}>Phone</Text>
            </View>
            <Text style={styles.infoValue}>+91 {profile.phone}</Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.infoRow}>
            <View style={styles.infoLabelWrap}>
              <Ionicons name="briefcase-outline" size={15} color={COLORS.muted} />
              <Text style={styles.infoLabel}>Role</Text>
            </View>
            <Text style={styles.infoValue}>{roleLabel}</Text>
          </View>
          {profile.branch?.name ? (
            <>
              <View style={styles.separator} />
              <View style={styles.infoRow}>
                <View style={styles.infoLabelWrap}>
                  <Ionicons name="business-outline" size={15} color={COLORS.muted} />
                  <Text style={styles.infoLabel}>Branch</Text>
                </View>
                <Text style={styles.infoValue}>{profile.branch.name}</Text>
              </View>
            </>
          ) : null}
          {profile.branchId ? (
            <>
              <View style={styles.separator} />
              <View style={styles.infoRow}>
                <View style={styles.infoLabelWrap}>
                  <Ionicons name="id-card-outline" size={15} color={COLORS.muted} />
                  <Text style={styles.infoLabel}>Branch ID</Text>
                </View>
                <Text style={styles.infoValue}>{profile.branchId}</Text>
              </View>
            </>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionRow}>
            <View style={styles.actionLeft}>
              <Ionicons name="refresh-circle-outline" size={19} color="#A78BFA" />
              <Text style={styles.actionText}>Refresh account data</Text>
            </View>
            <Pressable
              onPress={() => {
                if (!accessToken) return;
                setRefreshing(true);
                loadProfile();
              }}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.secondaryButtonPressed]}>
              <Text style={styles.secondaryButtonText}>Refresh</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.logoutCard}>
          <View style={styles.logoutTextWrap}>
            <Text style={styles.logoutTitle}>Session</Text>
            <Text style={styles.logoutSub}>Log out securely from this device.</Text>
          </View>
          <Pressable
            onPress={handleLogoutPress}
            style={({ pressed }) => [styles.logoutButton, pressed && styles.logoutPressed]}>
            <Ionicons name="log-out-outline" size={17} color={COLORS.danger} />
            <Text style={styles.logoutText}>Log Out</Text>
          </Pressable>
        </View>
      </ScrollView>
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
  scrollInner: {
    paddingBottom: 10,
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
  loaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    marginBottom: 10,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
  },
  headerSpacer: {
    width: 38,
  },
  heroCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 16,
    marginBottom: 24,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(167,139,250,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.35)',
    marginBottom: 12,
  },
  heroBadgeText: {
    color: '#C4B5FD',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  identityTextWrap: { flex: 1 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(79,142,247,0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(79,142,247,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    color: '#4F8EF7',
    fontSize: 26,
    fontWeight: '800',
  },
  name: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '800',
  },
  greeting: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 12,
    marginTop: 2,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  metaPillText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 16,
    marginBottom: 14,
  },
  sectionTitle: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
    gap: 10,
  },
  infoLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoLabel: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    fontWeight: '500',
  },
  infoValue: {
    flexShrink: 1,
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
  },
  separator: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  actionText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
  },
  secondaryButton: {
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.42)',
    backgroundColor: 'rgba(167,139,250,0.12)',
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonPressed: { opacity: 0.8 },
  secondaryButtonText: {
    color: '#C4B5FD',
    fontSize: 12,
    fontWeight: '700',
  },
  logoutCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 16,
    marginBottom: 8,
  },
  logoutTextWrap: { marginBottom: 12 },
  logoutTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 3,
  },
  logoutSub: {
    color: COLORS.muted,
    fontSize: 12,
  },
  logoutButton: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(229,57,53,0.45)',
    backgroundColor: 'rgba(229,57,53,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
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
