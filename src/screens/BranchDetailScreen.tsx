import React, { useEffect, useState } from 'react';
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
import {
  Branch,
  getBranchAdmin,
  replaceBranchAdmin,
  updateBranch,
  UpdateBranchPayload,
} from '../services/branchService';
import { AdminListUser, createBranchAdmin, listBranchAdmins } from '../services/customerService';

type Props = {
  branch: Branch;
  accessToken?: string | null;
  onBack?: () => void;
  /** Called after successful update so parent can refresh list state */
  onBranchUpdated?: (branch: Branch) => void;
};

const BRANCH_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE'] as const;

function str(v: string | null | undefined) {
  return v ?? '';
}

export default function BranchDetailScreen({
  branch: initial,
  accessToken,
  onBack,
  onBranchUpdated,
}: Props) {
  const insets = useSafeAreaInsets();
  const [branch, setBranch] = useState<Branch>(initial);

  const [locality, setLocality] = useState(str(branch.locality));
  const [city, setCity] = useState(str(branch.city));
  const [stateName, setStateName] = useState(str(branch.state));
  const [pincode, setPincode] = useState(str(branch.pincode));
  const [addressLine1, setAddressLine1] = useState(str(branch.addressLine1));
  const [addressLine2, setAddressLine2] = useState(str(branch.addressLine2));
  const [phone, setPhone] = useState(str(branch.phone));
  const [lat, setLat] = useState(branch.lat != null ? String(branch.lat) : '');
  const [lng, setLng] = useState(branch.lng != null ? String(branch.lng) : '');
  const [status, setStatus] = useState(str(branch.status) || 'ACTIVE');

  const [adminName, setAdminName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [existingBranchAdmins, setExistingBranchAdmins] = useState<AdminListUser[]>([]);
  const [selectedExistingAdminId, setSelectedExistingAdminId] = useState('');
  const [currentBranchAdmin, setCurrentBranchAdmin] = useState<{
    id: string;
    name: string;
    phone: string;
  } | null>(null);
  const [showCreateAdminForm, setShowCreateAdminForm] = useState(true);
  const [activeSection, setActiveSection] = useState<'admin' | 'branch'>('admin');
  const [loadingBranchAdmin, setLoadingBranchAdmin] = useState(false);

  const [error, setError] = useState('');
  const [createAdminError, setCreateAdminError] = useState('');
  const [saveOk, setSaveOk] = useState('');
  const [createAdminOk, setCreateAdminOk] = useState('');
  const [saving, setSaving] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [loadingExistingAdmins, setLoadingExistingAdmins] = useState(false);

  useEffect(() => {
    const fetchBranchAdmin = async () => {
      if (!accessToken) return;
      setLoadingBranchAdmin(true);
      try {
        const data = await getBranchAdmin(branch.id, accessToken);
        if (data.user) {
          setCurrentBranchAdmin({
            id: data.user.id,
            name: data.user.name,
            phone: data.user.phone,
          });
          setShowCreateAdminForm(false);
        } else {
          setCurrentBranchAdmin(null);
          setShowCreateAdminForm(true);
        }
      } catch (err) {
        setCurrentBranchAdmin(null);
      } finally {
        setLoadingBranchAdmin(false);
      }
    };

    fetchBranchAdmin();
  }, [accessToken, branch.id]);

  useEffect(() => {
    const fetchExistingBranchAdmins = async () => {
      if (!accessToken) return;
      setLoadingExistingAdmins(true);
      try {
        const data = await listBranchAdmins(accessToken);
        setExistingBranchAdmins(data.users ?? []);
      } catch (err) {
        setExistingBranchAdmins([]);
      } finally {
        setLoadingExistingAdmins(false);
      }
    };

    fetchExistingBranchAdmins();
  }, [accessToken]);

  const buildPatchPayload = (): UpdateBranchPayload => {
    const p: UpdateBranchPayload = {};
    if (locality.trim() !== str(branch.locality)) p.locality = locality.trim();
    if (city.trim() !== str(branch.city)) p.city = city.trim();
    if (stateName.trim() !== str(branch.state)) p.state = stateName.trim();
    if (pincode.trim() !== str(branch.pincode)) p.pincode = pincode.trim();
    if (addressLine1.trim() !== str(branch.addressLine1)) p.addressLine1 = addressLine1.trim();

    const a2 = addressLine2.trim();
    const prevA2 = str(branch.addressLine2);
    if (a2 !== prevA2) p.addressLine2 = a2 || null;

    const ph = phone.trim();
    const prevPh = str(branch.phone);
    if (ph !== prevPh) p.phone = ph || null;

    const latNum = lat.trim() ? Number(lat) : null;
    const lngNum = lng.trim() ? Number(lng) : null;
    if (latNum !== branch.lat) p.lat = latNum;
    if (lngNum !== branch.lng) p.lng = lngNum;

    if (status.trim() !== str(branch.status)) p.status = status.trim();

    return p;
  };

  const handleSave = async () => {
    setError('');
    setSaveOk('');
    if (!accessToken) {
      setError('Missing session.');
      return;
    }
    const latNum = lat.trim() ? Number(lat) : null;
    const lngNum = lng.trim() ? Number(lng) : null;
    if (lat.trim() && Number.isNaN(latNum as number)) {
      setError('Latitude must be a valid number.');
      return;
    }
    if (lng.trim() && Number.isNaN(lngNum as number)) {
      setError('Longitude must be a valid number.');
      return;
    }

    const patchPayload = buildPatchPayload();
    const keys = Object.keys(patchPayload);
    if (keys.length === 0) {
      setError('Change at least one field to update.');
      return;
    }
    setSaving(true);
    try {
      const data = await updateBranch(branch.id, patchPayload, accessToken);
      setBranch(data.branch);
      onBranchUpdated?.(data.branch);
      setSaveOk('Branch updated.');
      setLocality(str(data.branch.locality));
      setCity(str(data.branch.city));
      setStateName(str(data.branch.state));
      setPincode(str(data.branch.pincode));
      setAddressLine1(str(data.branch.addressLine1));
      setAddressLine2(str(data.branch.addressLine2));
      setPhone(str(data.branch.phone));
      setLat(data.branch.lat != null ? String(data.branch.lat) : '');
      setLng(data.branch.lng != null ? String(data.branch.lng) : '');
      setStatus(str(data.branch.status));
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message || 'Update failed.');
      } else {
        setError('Network error.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateBranchAdmin = async () => {
    setCreateAdminError('');
    setCreateAdminOk('');
    if (!accessToken) {
      setCreateAdminError('Missing session.');
      return;
    }
    if (!adminName.trim() || !adminPhone.trim() || !adminPassword.trim()) {
      setCreateAdminError('Name, phone and password are required.');
      return;
    }
    if (adminPhone.replace(/\D/g, '').length < 10) {
      setCreateAdminError('Phone must be a valid 10-digit number.');
      return;
    }
    if (adminPassword.length < 8) {
      setCreateAdminError('Password must be at least 8 characters.');
      return;
    }

    setCreatingAdmin(true);
    try {
      const isReplacing = !!currentBranchAdmin;
      const data = isReplacing
        ? await replaceBranchAdmin(
            branch.id,
            {
              name: adminName.trim(),
              phone: adminPhone.trim(),
              password: adminPassword,
            },
            accessToken,
          )
        : await createBranchAdmin(
            {
              name: adminName.trim(),
              phone: adminPhone.trim(),
              password: adminPassword,
              branchId: branch.id,
            },
            accessToken,
          );
      setCreateAdminOk(
        isReplacing
          ? `Branch admin replaced with "${data.user.name}" successfully.`
          : `Branch admin "${data.user.name}" created successfully.`,
      );
      setCurrentBranchAdmin({
        id: data.user.id,
        name: data.user.name,
        phone: data.user.phone,
      });
      if (data.branch?.adminUserId) {
        setBranch(prev => ({ ...prev, adminUserId: data.branch?.adminUserId ?? prev.adminUserId }));
      }
      setShowCreateAdminForm(false);
      setAdminName('');
      setAdminPhone('');
      setAdminPassword('');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setCreateAdminError(err.message || 'Unable to create branch admin.');
      } else {
        setCreateAdminError('Network error.');
      }
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleAssignExistingBranchAdmin = async () => {
    setCreateAdminError('');
    setCreateAdminOk('');
    if (!accessToken) {
      setCreateAdminError('Missing session.');
      return;
    }
    if (!selectedExistingAdminId) {
      setCreateAdminError('Select a branch admin from the list.');
      return;
    }

    setCreatingAdmin(true);
    try {
      const data = await replaceBranchAdmin(
        branch.id,
        { userId: selectedExistingAdminId },
        accessToken,
      );
      setCreateAdminOk(`Branch admin set to "${data.user.name}" successfully.`);
      setCurrentBranchAdmin({
        id: data.user.id,
        name: data.user.name,
        phone: data.user.phone,
      });
      setShowCreateAdminForm(false);
      setSelectedExistingAdminId('');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setCreateAdminError(err.message || 'Unable to assign selected branch admin.');
      } else {
        setCreateAdminError('Network error.');
      }
    } finally {
      setCreatingAdmin(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        automaticallyAdjustKeyboardInsets>
        <Text style={styles.h1}>{branch.branchCode}</Text>
        <Text style={styles.subtitle}>Manage admins and branch details from one place.</Text>

        <View style={styles.overviewCard}>
          <View style={styles.overviewRow}>
            <Text style={styles.overviewLabel}>Location</Text>
            <Text style={styles.overviewValue}>{city}, {stateName}</Text>
          </View>
          <View style={styles.overviewRow}>
            <Text style={styles.overviewLabel}>Status</Text>
            <View style={[styles.statusBadge, status === 'ACTIVE' ? styles.statusActive : styles.statusInactive]}>
              <Text style={styles.statusBadgeText}>{status}</Text>
            </View>
          </View>
        </View>

        <View style={styles.segmentRow}>
          <Pressable
            onPress={() => setActiveSection('admin')}
            style={({ pressed }) => [
              styles.segmentBtn,
              activeSection === 'admin' && styles.segmentBtnActive,
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.segmentText, activeSection === 'admin' && styles.segmentTextActive]}>
              Admin Management
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveSection('branch')}
            style={({ pressed }) => [
              styles.segmentBtn,
              activeSection === 'branch' && styles.segmentBtnActive,
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.segmentText, activeSection === 'branch' && styles.segmentTextActive]}>
              Branch Details
            </Text>
          </Pressable>
        </View>

        {activeSection === 'branch' ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Edit branch</Text>
            <TextInput style={styles.input} placeholder="Locality" placeholderTextColor={COLORS.muted} value={locality} onChangeText={setLocality} />
            <TextInput style={styles.input} placeholder="City" placeholderTextColor={COLORS.muted} value={city} onChangeText={setCity} />
            <TextInput style={styles.input} placeholder="State" placeholderTextColor={COLORS.muted} value={stateName} onChangeText={setStateName} />
            <TextInput style={styles.input} placeholder="Pincode" placeholderTextColor={COLORS.muted} value={pincode} keyboardType="number-pad" onChangeText={setPincode} />
            <TextInput style={styles.input} placeholder="Address line 1" placeholderTextColor={COLORS.muted} value={addressLine1} onChangeText={setAddressLine1} />
            <TextInput style={styles.input} placeholder="Address line 2" placeholderTextColor={COLORS.muted} value={addressLine2} onChangeText={setAddressLine2} />
            <TextInput style={styles.input} placeholder="Phone" placeholderTextColor={COLORS.muted} value={phone} keyboardType="phone-pad" onChangeText={setPhone} />
            <View style={styles.row}>
              <TextInput style={[styles.input, styles.half]} placeholder="Lat" placeholderTextColor={COLORS.muted} value={lat} keyboardType="decimal-pad" onChangeText={setLat} />
              <TextInput style={[styles.input, styles.half]} placeholder="Lng" placeholderTextColor={COLORS.muted} value={lng} keyboardType="decimal-pad" onChangeText={setLng} />
            </View>
            <View style={styles.statusGroup}>
              <Text style={styles.hint}>Status</Text>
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
                        pressed && styles.pressed,
                      ]}>
                      <Text style={[styles.statusChipText, selected && styles.statusChipTextSelected]}>
                        {option}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {error ? <Text style={styles.err}>{error}</Text> : null}
            {saveOk ? <Text style={styles.ok}>{saveOk}</Text> : null}

            <Pressable
              onPress={handleSave}
              disabled={saving}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed, saving && styles.disabled]}>
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Save changes</Text>}
            </Pressable>
          </View>
        ) : null}

        {activeSection === 'admin' ? (
        <View style={styles.card}>
          {loadingBranchAdmin ? (
            <Text style={styles.hint}>Loading admin details...</Text>
          ) : null}
          {currentBranchAdmin ? (
            <View style={styles.adminMetaCard}>
              <Text style={styles.adminMetaTitle}>Assigned Branch Admin</Text>
              <Text style={styles.adminMetaText}>{currentBranchAdmin.name}</Text>
              <Text style={styles.adminMetaText}>+91 {currentBranchAdmin.phone}</Text>
            </View>
          ) : null}
          {!showCreateAdminForm && currentBranchAdmin ? (
            <>
              <Text style={styles.cardTitle}>Branch Admin Assigned</Text>
              <Text style={styles.hint}>
                This branch already has an admin. Use replace only if needed.
              </Text>
              <Pressable
                onPress={() => {
                  setCreateAdminError('');
                  setCreateAdminOk('');
                  setShowCreateAdminForm(true);
                }}
                style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}>
                <Text style={styles.secondaryBtnText}>Replace Branch Admin</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.cardTitle}>Select Existing Branch Admin</Text>
              <Text style={styles.hint}>Quick assign from existing BRANCH_ADMIN users.</Text>
              {loadingExistingAdmins ? (
                <Text style={styles.hint}>Loading branch admins...</Text>
              ) : existingBranchAdmins.length === 0 ? (
                <Text style={styles.hint}>No existing branch admins found.</Text>
              ) : (
                <View style={styles.userList}>
                  {existingBranchAdmins.map(u => {
                    const selected = selectedExistingAdminId === u.id;
                    return (
                      <Pressable
                        key={u.id}
                        onPress={() => setSelectedExistingAdminId(u.id)}
                        style={({ pressed }) => [
                          styles.userChip,
                          selected && styles.userChipSelected,
                          pressed && styles.pressed,
                        ]}>
                        <Text style={styles.userChipName}>{u.name}</Text>
                        <Text style={styles.userChipMeta}>+91 {u.phone}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              <Pressable
                onPress={handleAssignExistingBranchAdmin}
                disabled={creatingAdmin || !selectedExistingAdminId}
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  pressed && styles.pressed,
                  (creatingAdmin || !selectedExistingAdminId) && styles.disabled,
                ]}>
                {creatingAdmin ? (
                  <ActivityIndicator color={COLORS.accent} />
                ) : (
                  <Text style={styles.secondaryBtnText}>Assign Selected Admin</Text>
                )}
              </Pressable>

              <Text style={styles.hint}>Or create a new branch admin below.</Text>

              <Text style={styles.cardTitle}>
                {currentBranchAdmin ? 'Replace Branch Admin' : 'Create Branch Admin'}
              </Text>
              <Text style={styles.hint}>Create a dedicated BRANCH_ADMIN user for this branch.</Text>
              {currentBranchAdmin ? (
                <Text style={styles.warningText}>
                  Replacing will assign a new admin user to this branch.
                </Text>
              ) : null}
              <TextInput
                style={styles.input}
                placeholder="Full name"
                placeholderTextColor={COLORS.muted}
                value={adminName}
                onChangeText={setAdminName}
              />
              <TextInput
                style={styles.input}
                placeholder="Phone"
                placeholderTextColor={COLORS.muted}
                value={adminPhone}
                keyboardType="phone-pad"
                onChangeText={setAdminPhone}
              />
              <TextInput
                style={styles.input}
                placeholder="Password (min 8 chars)"
                placeholderTextColor={COLORS.muted}
                value={adminPassword}
                onChangeText={setAdminPassword}
                secureTextEntry
                autoCapitalize="none"
              />
              {createAdminError ? <Text style={styles.err}>{createAdminError}</Text> : null}
              {createAdminOk ? <Text style={styles.ok}>{createAdminOk}</Text> : null}
              <View style={styles.actionRow}>
                {currentBranchAdmin ? (
                  <Pressable
                    onPress={() => setShowCreateAdminForm(false)}
                    style={({ pressed }) => [styles.ghostBtn, pressed && styles.pressed]}>
                    <Text style={styles.ghostBtnText}>Cancel</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={handleCreateBranchAdmin}
                  disabled={creatingAdmin}
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    currentBranchAdmin && styles.secondaryBtnFlex,
                    pressed && styles.pressed,
                    creatingAdmin && styles.disabled,
                  ]}>
                  {creatingAdmin ? (
                    <ActivityIndicator color={COLORS.accent} />
                  ) : (
                    <Text style={styles.secondaryBtnText}>
                      {currentBranchAdmin ? 'Replace Admin' : 'Create Branch Admin'}
                    </Text>
                  )}
                </Pressable>
              </View>
            </>
          )}
        </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const COLORS = {
  dark: '#0F1929',
  card: '#161F2E',
  border: 'rgba(255,255,255,0.08)',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.55)',
  accent: '#4F8EF7',
  ok: '#34D399',
  err: '#E53935',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark, paddingHorizontal: 20 },
  scrollView: { flex: 1 },
  topBar: { marginBottom: 8 },
  backBtn: { alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 4 },
  backText: { color: COLORS.accent, fontSize: 16, fontWeight: '600' },
  scroll: {},
  h1: { color: COLORS.white, fontSize: 26, fontWeight: '800', marginBottom: 4 },
  subtitle: { color: COLORS.muted, fontSize: 13, marginBottom: 10 },
  overviewCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 12,
    marginBottom: 10,
    gap: 8,
  },
  overviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overviewLabel: { color: COLORS.muted, fontSize: 12, fontWeight: '600' },
  overviewValue: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusActive: { backgroundColor: 'rgba(52,211,153,0.22)' },
  statusInactive: { backgroundColor: 'rgba(245,158,11,0.2)' },
  statusBadgeText: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
  segmentRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  segmentBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    borderColor: 'rgba(79,142,247,0.7)',
    backgroundColor: 'rgba(79,142,247,0.16)',
  },
  segmentText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' },
  segmentTextActive: { color: COLORS.white },
  adminMetaCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.4)',
    backgroundColor: 'rgba(52,211,153,0.12)',
    padding: 10,
    marginBottom: 12,
    gap: 2,
  },
  adminMetaTitle: {
    color: COLORS.ok,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  adminMetaText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.04)',
    padding: 14,
    marginBottom: 16,
    gap: 10,
  },
  cardTitle: { color: COLORS.white, fontSize: 16, fontWeight: '700', marginBottom: 2 },
  hint: { color: COLORS.muted, fontSize: 12, marginBottom: 4 },
  warningText: {
    color: '#F59E0B',
    fontSize: 12,
    marginBottom: 4,
  },
  userList: {
    gap: 8,
    marginBottom: 4,
  },
  userChip: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  userChipSelected: {
    borderColor: 'rgba(79,142,247,0.7)',
    backgroundColor: 'rgba(79,142,247,0.16)',
  },
  userChipName: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  userChipMeta: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 2,
  },
  statusGroup: {
    gap: 8,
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
    borderColor: COLORS.border,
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
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    color: COLORS.white,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  err: { color: COLORS.err, fontSize: 12 },
  ok: { color: COLORS.ok, fontSize: 12 },
  primaryBtn: {
    marginTop: 4,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtn: {
    marginTop: 4,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  ghostBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryBtnFlex: {
    flex: 1,
  },
  secondaryBtnText: { color: COLORS.accent, fontSize: 15, fontWeight: '700' },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.88 },
  disabled: { opacity: 0.65 },
});
