import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiRequestError } from '../services/apiClient';
import { LoginResponse, RegisteredUser, loginCustomer } from '../services/customerService';

type Props = {
  onSuccess?: (user: RegisteredUser, session?: LoginResponse) => void;
  onBack?: () => void;
};

const BRANCH_ADMIN_ROLE = 'BRANCH_ADMIN';

export default function BranchAdminLoginScreen({ onSuccess, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const validate = () => {
    if (!phone.trim() || !password.trim()) {
      setError('Phone and password are required.');
      return false;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Enter a valid 10-digit phone number.');
      return false;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return false;
    }
    return true;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    setError('');
    try {
      const data = await loginCustomer({
        phone: phone.trim(),
        password,
      });
      const role = (data.user.role || '').toUpperCase();
      if (role !== BRANCH_ADMIN_ROLE) {
        if (role === 'ADMIN') {
          setError('Platform admins use a different sign-in. Contact your team.');
        } else {
          setError('This account is not a branch admin. Use customer sign-in instead.');
        }
        return;
      }
      onSuccess?.(data.user, data);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.code === 'INVALID_CREDENTIALS') {
          setError('Invalid phone number or password.');
        } else if (err.code === 'VALIDATION_ERROR') {
          setError(err.message);
        } else {
          setError(err.message || 'Unable to sign in.');
        }
      } else {
        setError('Network error. Check your connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.topBar}>
          {onBack ? (
            <Pressable onPress={onBack} hitSlop={12} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={24} color={COLORS.accent} />
              <Text style={styles.backText}>Back</Text>
            </Pressable>
          ) : (
            <View style={styles.backPlaceholder} />
          )}
        </View>

        <View style={styles.content}>
          <View style={styles.iconPill}>
            <Ionicons name="storefront" size={28} color="#A78BFA" />
          </View>
          <Text style={styles.title}>Branch admin</Text>
          <Text style={styles.subtitle}>Sign in with the phone and password issued for your branch.</Text>

          <View style={[styles.inputBox, !!error && styles.inputBoxError]}>
            <TextInput
              style={styles.inputText}
              placeholder="10-digit mobile number"
              placeholderTextColor={COLORS.muted}
              value={phone}
              onChangeText={v => {
                setPhone(v);
                if (error) setError('');
              }}
              keyboardType="phone-pad"
              autoCapitalize="none"
              returnKeyType="next"
            />
          </View>

          <View style={[styles.inputBox, !!error && styles.inputBoxError]}>
            <TextInput
              style={styles.inputText}
              placeholder="Password"
              placeholderTextColor={COLORS.muted}
              value={password}
              onChangeText={v => {
                setPassword(v);
                if (error) setError('');
              }}
              secureTextEntry={!passwordVisible}
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
            <Pressable onPress={() => setPasswordVisible(v => !v)} hitSlop={10}>
              <Text style={styles.eyeBtn}>{passwordVisible ? '🙈' : '👁️'}</Text>
            </Pressable>
          </View>

          {error ? (
            <View style={styles.errorRow}>
              <Text style={styles.errorDot}>●</Text>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
          <Pressable
            style={({ pressed }) => [
              styles.ctaButton,
              pressed && styles.ctaPressed,
              loading && styles.ctaDisabled,
            ]}
            onPress={handleLogin}
            disabled={loading}>
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.ctaText}>Sign in to branch</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const COLORS = {
  dark: '#0F1929',
  accent: '#4F8EF7',
  accentDark: '#2563EB',
  white: '#FFFFFF',
  muted: '#8FA3BF',
  error: '#E53935',
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.dark,
  },
  flex: { flex: 1 },
  topBar: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
  },
  backText: {
    color: COLORS.accent,
    fontSize: 17,
    fontWeight: '600',
  },
  backPlaceholder: { height: 28 },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 12,
  },
  iconPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(167,139,250,0.12)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.28)',
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.white,
    lineHeight: 40,
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.45)',
    marginBottom: 36,
    lineHeight: 20,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 20,
    height: 60,
    marginBottom: 12,
  },
  inputBoxError: {
    borderColor: COLORS.error,
    backgroundColor: 'rgba(229,57,53,0.08)',
  },
  inputText: {
    flex: 1,
    fontSize: 17,
    color: COLORS.white,
    fontWeight: '500',
    paddingVertical: 0,
  },
  eyeBtn: {
    fontSize: 18,
    paddingLeft: 10,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  errorDot: {
    fontSize: 8,
    color: COLORS.error,
    lineHeight: 16,
  },
  errorText: {
    fontSize: 13,
    color: COLORS.error,
    flex: 1,
  },
  footer: {
    paddingHorizontal: 28,
    paddingTop: 16,
  },
  ctaButton: {
    backgroundColor: '#7C3AED',
    height: 58,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  ctaPressed: {
    opacity: 0.92,
  },
  ctaDisabled: {
    opacity: 0.6,
  },
  ctaText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
