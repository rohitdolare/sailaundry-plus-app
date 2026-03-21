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
import { ApiRequestError } from '../services/apiClient';
import { RegisteredUser, registerCustomer } from '../services/customerService';

type Props = {
  user: RegisteredUser;
};

export default function BranchAdminAddCustomerScreen({ user }: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!name.trim() || !phone.trim() || !password.trim()) {
      setError('Fill in name, phone, and a password for the customer.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Enter a valid 10-digit phone number.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await registerCustomer({
        name: name.trim(),
        phone: phone.trim(),
        password,
      });
      Alert.alert('Customer added', 'They can sign in with this phone and password.');
      setName('');
      setPhone('');
      setPassword('');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.code === 'USER_ALREADY_EXISTS' || err.code === 'DUPLICATE_PHONE') {
          setError('An account with this phone already exists.');
        } else {
          setError(err.message || 'Could not register.');
        }
      } else {
        setError('Network error. Try again.');
      }
    } finally {
      setLoading(false);
    }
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
          <Ionicons name="person-add-outline" size={28} color={COLORS.accent} />
          <Text style={styles.title}>Add customer</Text>
          <Text style={styles.sub}>
            Register a new customer account so they can track orders in the app.
          </Text>
          {user.branchId ? (
            <Text style={styles.branchHint}>Branch ID: {user.branchId}</Text>
          ) : null}
        </View>

        <Text style={styles.label}>Full name</Text>
        <TextInput
          style={styles.input}
          placeholder="Customer name"
          placeholderTextColor={COLORS.muted}
          autoCapitalize="words"
          value={name}
          onChangeText={t => {
            setName(t);
            setError('');
          }}
        />

        <Text style={styles.label}>Phone</Text>
        <TextInput
          style={styles.input}
          placeholder="10-digit mobile"
          placeholderTextColor={COLORS.muted}
          keyboardType="phone-pad"
          value={phone}
          onChangeText={t => {
            setPhone(t);
            setError('');
          }}
        />

        <Text style={styles.label}>Temporary password</Text>
        <TextInput
          style={styles.input}
          placeholder="Min. 8 characters — share securely"
          placeholderTextColor={COLORS.muted}
          secureTextEntry
          value={password}
          onChangeText={t => {
            setPassword(t);
            setError('');
          }}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          onPress={submit}
          disabled={loading}
          style={({ pressed }) => [styles.submit, pressed && !loading && styles.submitPressed]}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="person-add" size={22} color="#fff" />
              <Text style={styles.submitText}>Register customer</Text>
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
  danger: '#E57373',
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
  error: {
    color: COLORS.danger,
    fontSize: 14,
    marginBottom: 12,
    marginTop: -6,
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
