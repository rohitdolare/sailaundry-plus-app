import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiRequestError } from '../services/apiClient';
import { createBranch } from '../services/branchService';
import type { AdminTabId } from './AdminDashboardScreen';

type Props = {
  accessToken?: string | null;
  onBack?: () => void;
  /** Hides back button; used inside bottom-tab shell. */
  embedded?: boolean;
  /** After successful create, switch tab (e.g. to branch list). */
  onTabChange?: (tab: AdminTabId) => void;
};

const BRANCH_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE'] as const;

export default function CreateBranchScreen({ accessToken, onBack, embedded, onTabChange }: Props) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = React.useState<1 | 2>(1);
  const [branchCode, setBranchCode] = React.useState('');
  const [locality, setLocality] = React.useState('');
  const [city, setCity] = React.useState('');
  const [stateName, setStateName] = React.useState('');
  const [pincode, setPincode] = React.useState('');
  const [addressLine1, setAddressLine1] = React.useState('');
  const [addressLine2, setAddressLine2] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [lat, setLat] = React.useState('');
  const [lng, setLng] = React.useState('');
  const [status, setStatus] = React.useState('ACTIVE');
  const [error, setError] = React.useState('');
  const [success, setSuccess] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const validateRequired = () => {
    if (
      !branchCode.trim() ||
      !locality.trim() ||
      !city.trim() ||
      !stateName.trim() ||
      !pincode.trim() ||
      !addressLine1.trim()
    ) {
      setError('branchCode, locality, city, state, pincode and addressLine1 are required.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    setError('');
    if (!validateRequired()) return;
    setStep(2);
  };

  const handleCreateBranch = async () => {
    setError('');
    setSuccess('');

    if (!validateRequired()) return;
    if (phone.trim() && phone.replace(/\D/g, '').length < 10) {
      setError('If provided, phone must be a valid 10-digit number.');
      return;
    }
    if (!accessToken) {
      setError('Missing admin session. Please sign in again.');
      return;
    }

    setLoading(true);
    try {
      const parsedLat = lat.trim() ? Number(lat) : undefined;
      const parsedLng = lng.trim() ? Number(lng) : undefined;
      if ((lat.trim() && Number.isNaN(parsedLat)) || (lng.trim() && Number.isNaN(parsedLng))) {
        setError('Latitude and longitude must be valid numbers.');
        setLoading(false);
        return;
      }

      const data = await createBranch(
        {
          branchCode: branchCode.trim(),
          locality: locality.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
          addressLine1: addressLine1.trim(),
          addressLine2: addressLine2.trim() || undefined,
          phone: phone.trim() || undefined,
          lat: parsedLat,
          lng: parsedLng,
          status: status.trim() || undefined,
        },
        accessToken,
      );
      setSuccess(`Branch "${data.branch.branchCode}" created successfully.`);
      setBranchCode('');
      setLocality('');
      setCity('');
      setStateName('');
      setPincode('');
      setAddressLine1('');
      setAddressLine2('');
      setPhone('');
      setLat('');
      setLng('');
      setStatus('ACTIVE');
      setStep(1);
      if (embedded && onTabChange) {
        onTabChange('branches');
      }
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message || 'Unable to create branch.');
      } else {
        setError('Network error. Check your connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      {embedded ? (
        <View style={styles.headerEmbedded}>
          <Text style={styles.title}>Create Branch</Text>
          <Text style={styles.headerSub}>Two quick steps</Text>
        </View>
      ) : (
        <View style={styles.header}>
          <Pressable onPress={onBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Create Branch</Text>
        </View>
      )}

      <View style={styles.stepRow}>
        <View style={[styles.stepChip, step === 1 && styles.stepChipActive]}>
          <Text style={[styles.stepText, step === 1 && styles.stepTextActive]}>1. Required</Text>
        </View>
        <View style={[styles.stepChip, step === 2 && styles.stepChipActive]}>
          <Text style={[styles.stepText, step === 2 && styles.stepTextActive]}>2. Optional</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        automaticallyAdjustKeyboardInsets>
        {step === 1 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Branch basics</Text>
            <Text style={styles.cardSub}>Fill only the required details to move fast.</Text>

            <TextInput style={styles.input} placeholder="Branch code*" placeholderTextColor={COLORS.muted} value={branchCode} onChangeText={setBranchCode} />
            <TextInput style={styles.input} placeholder="Locality*" placeholderTextColor={COLORS.muted} value={locality} onChangeText={setLocality} />
            <TextInput style={styles.input} placeholder="City*" placeholderTextColor={COLORS.muted} value={city} onChangeText={setCity} />
            <TextInput style={styles.input} placeholder="State*" placeholderTextColor={COLORS.muted} value={stateName} onChangeText={setStateName} />
            <TextInput style={styles.input} placeholder="Pincode*" placeholderTextColor={COLORS.muted} value={pincode} keyboardType="number-pad" onChangeText={setPincode} />
            <TextInput style={styles.input} placeholder="Address line 1*" placeholderTextColor={COLORS.muted} value={addressLine1} onChangeText={setAddressLine1} />

            <Pressable onPress={handleNext} style={({ pressed }) => [styles.secondaryButton, pressed && styles.createButtonPressed]}>
              <Text style={styles.secondaryButtonText}>Continue</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Optional details</Text>
            <Text style={styles.cardSub}>Add extra data or create branch now.</Text>

            <TextInput style={styles.input} placeholder="Address line 2" placeholderTextColor={COLORS.muted} value={addressLine2} onChangeText={setAddressLine2} />
            <TextInput style={styles.input} placeholder="Phone" placeholderTextColor={COLORS.muted} value={phone} keyboardType="phone-pad" onChangeText={setPhone} />
            <View style={styles.row}>
              <TextInput style={[styles.input, styles.halfInput]} placeholder="Latitude" placeholderTextColor={COLORS.muted} value={lat} keyboardType="decimal-pad" onChangeText={setLat} />
              <TextInput style={[styles.input, styles.halfInput]} placeholder="Longitude" placeholderTextColor={COLORS.muted} value={lng} keyboardType="decimal-pad" onChangeText={setLng} />
            </View>
            <View style={styles.statusGroup}>
              <Text style={styles.statusLabel}>Status</Text>
              <View style={styles.statusRow}>
                {BRANCH_STATUS_OPTIONS.map(option => {
                  const selected = status === option;
                  return (
                    <Pressable
                      key={option}
                      onPress={() => setStatus(option)}
                      style={({ pressed }) => [
                        styles.statusChip,
                        selected && styles.statusChipSelected,
                        pressed && styles.createButtonPressed,
                      ]}>
                      <Text style={[styles.statusChipText, selected && styles.statusChipTextSelected]}>
                        {option}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.actionRow}>
              <Pressable onPress={() => setStep(1)} style={({ pressed }) => [styles.ghostButton, pressed && styles.createButtonPressed]}>
                <Text style={styles.ghostButtonText}>Back</Text>
              </Pressable>
              <Pressable onPress={handleCreateBranch} disabled={loading} style={({ pressed }) => [styles.createButton, pressed && styles.createButtonPressed, loading && styles.createButtonDisabled]}>
                {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.createButtonText}>Create Branch</Text>}
              </Pressable>
            </View>
          </View>
        )}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {success ? <Text style={styles.successText}>{success}</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const COLORS = {
  dark: '#0F1929',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.6)',
  cardBorder: 'rgba(255,255,255,0.08)',
  success: '#34D399',
  danger: '#E53935',
  accent: '#4F8EF7',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark, paddingHorizontal: 20 },
  scroll: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, marginBottom: 14 },
  headerEmbedded: { alignItems: 'center', marginTop: 12, marginBottom: 14 },
  headerSub: { color: 'rgba(255,255,255,0.55)', fontSize: 12, marginTop: 4 },
  backButton: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.1)' },
  backButtonText: { color: COLORS.white, fontSize: 13, fontWeight: '600' },
  title: { color: COLORS.white, fontSize: 22, fontWeight: '800' },
  stepRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  stepChip: {
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  stepChipActive: {
    borderColor: 'rgba(79,142,247,0.45)',
    backgroundColor: 'rgba(79,142,247,0.16)',
  },
  stepText: { color: COLORS.muted, fontSize: 12, fontWeight: '600' },
  stepTextActive: { color: COLORS.white },
  form: { gap: 10 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    backgroundColor: 'rgba(255,255,255,0.04)',
    padding: 12,
    gap: 10,
  },
  cardTitle: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  cardSub: { color: COLORS.muted, fontSize: 12, marginBottom: 2 },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 14,
    color: COLORS.white,
  },
  row: { flexDirection: 'row', gap: 10 },
  halfInput: { flex: 1 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  ghostButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostButtonText: { color: COLORS.white, fontSize: 14, fontWeight: '600' },
  secondaryButton: {
    marginTop: 4,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: { color: COLORS.accent, fontSize: 15, fontWeight: '700' },
  statusGroup: {
    gap: 8,
  },
  statusLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statusChip: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusChipSelected: {
    borderColor: 'rgba(79,142,247,0.7)',
    backgroundColor: 'rgba(79,142,247,0.16)',
  },
  statusChipText: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  statusChipTextSelected: {
    color: COLORS.white,
  },
  createButton: { flex: 1, height: 48, borderRadius: 12, backgroundColor: COLORS.accent, alignItems: 'center', justifyContent: 'center' },
  createButtonPressed: { opacity: 0.85 },
  createButtonDisabled: { opacity: 0.7 },
  createButtonText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  errorText: { color: COLORS.danger, fontSize: 12 },
  successText: { color: COLORS.success, fontSize: 12 },
});
