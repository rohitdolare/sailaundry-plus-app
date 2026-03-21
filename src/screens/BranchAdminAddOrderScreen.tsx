import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RegisteredUser } from '../services/customerService';
import type { BranchAdminTabId } from './branchAdminTabs';

type Props = {
  user: RegisteredUser;
  accessToken: string | null;
  onNavigate: (tab: BranchAdminTabId) => void;
};

export default function BranchAdminAddOrderScreen({ user, accessToken: _accessToken, onNavigate }: Props) {
  const insets = useSafeAreaInsets();
  const [customerPhone, setCustomerPhone] = useState('');
  const [items, setItems] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = () => {
    const digits = customerPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      Alert.alert('Check phone', 'Enter a valid 10-digit customer number.');
      return;
    }
    if (!items.trim()) {
      Alert.alert('Items required', 'Describe items or services for this order.');
      return;
    }
    setLoading(true);
    // Replace with POST /api/branch/orders when available
    setTimeout(() => {
      setLoading(false);
      Alert.alert('Order recorded', 'Saved locally until your API is connected.', [
        {
          text: 'View orders',
          onPress: () => onNavigate('orders'),
        },
        { text: 'OK', style: 'cancel' },
      ]);
      setCustomerPhone('');
      setItems('');
      setNotes('');
    }, 400);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.inner, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Ionicons name="add-circle-outline" size={28} color={COLORS.accent} />
          <Text style={styles.title}>New order</Text>
          <Text style={styles.sub}>
            Walk-in or call-in — capture customer phone and what they’re handing over.
          </Text>
          {user.branchId ? (
            <Text style={styles.branchHint}>Branch ID: {user.branchId}</Text>
          ) : null}
        </View>

        <Text style={styles.label}>Customer phone</Text>
        <TextInput
          style={styles.input}
          placeholder="+91 …"
          placeholderTextColor={COLORS.muted}
          keyboardType="phone-pad"
          value={customerPhone}
          onChangeText={setCustomerPhone}
        />

        <Text style={styles.label}>Items / service</Text>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          placeholder="e.g. Shirt × 3, dry clean kurta × 2"
          placeholderTextColor={COLORS.muted}
          multiline
          value={items}
          onChangeText={setItems}
        />

        <Text style={styles.label}>Notes (optional)</Text>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          placeholder="Stains, starch, delivery…"
          placeholderTextColor={COLORS.muted}
          multiline
          value={notes}
          onChangeText={setNotes}
        />

        <Pressable
          onPress={submit}
          disabled={loading}
          style={({ pressed }) => [styles.submit, pressed && !loading && styles.submitPressed]}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={22} color="#fff" />
              <Text style={styles.submitText}>Create order</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const COLORS = {
  dark: '#0F1929',
  card: '#161F2E',
  border: 'rgba(255,255,255,0.1)',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.45)',
  accent: '#A78BFA',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark },
  inner: { paddingHorizontal: 24, paddingTop: 12 },
  header: { marginBottom: 24 },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 12,
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 14,
    color: COLORS.muted,
    marginTop: 8,
    lineHeight: 21,
  },
  branchHint: {
    marginTop: 10,
    fontSize: 12,
    color: 'rgba(255,255,255,0.35)',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.white,
    marginBottom: 18,
  },
  inputMultiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  submit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 54,
    borderRadius: 14,
    backgroundColor: 'rgba(167,139,250,0.45)',
    marginTop: 8,
  },
  submitPressed: { opacity: 0.9 },
  submitText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
