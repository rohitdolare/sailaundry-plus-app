import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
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
import { useScrollFieldAboveKeyboard } from '../hooks/useScrollFieldAboveKeyboard';
import { ApiRequestError } from '../services/apiClient';
import { LoginResponse, RegisteredUser, loginCustomer } from '../services/customerService';

type Props = {
  onSuccess?: (user: RegisteredUser, session?: LoginResponse) => void;
  onRegisterPress?: () => void;
  /** Shows a back control to return to the auth landing screen. */
  onBack?: () => void;
};

export default function LoginScreen({ onSuccess, onRegisterPress, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const keyboardHeightRef = useRef(0);
  const phoneFieldRef = useRef<View>(null);
  const passwordFieldRef = useRef<View>(null);
  const { scrollRef, onScroll, scrollFieldIntoView } = useScrollFieldAboveKeyboard({
    keyboardHeightRef,
  });
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [keyboardPad, setKeyboardPad] = useState(0);

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      e => {
        const h = e.endCoordinates.height;
        keyboardHeightRef.current = h;
        setKeyboardPad(h);
      },
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        keyboardHeightRef.current = 0;
        setKeyboardPad(0);
      },
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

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
      onSuccess?.(data.user, data);
    } catch (err) {
      console.error('[LoginScreen] login error', err);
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
      <View style={styles.flex}>
        <View style={styles.bubbleOne} pointerEvents="none" />
        <View style={styles.bubbleTwo} pointerEvents="none" />
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: insets.bottom + 28 + keyboardPad }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          onScroll={onScroll}
          scrollEventThrottle={16}>
          {onBack ? (
            <View style={styles.topBar}>
              <Pressable onPress={onBack} hitSlop={12} style={styles.backRow}>
                <Ionicons name="chevron-back" size={24} color={COLORS.accent} />
                <Text style={styles.backLink}>Back</Text>
              </Pressable>
            </View>
          ) : null}
          <View style={styles.content}>
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>Laundry Cloud Access</Text>
              <View style={styles.heroTags}>
                <View style={styles.heroTag}>
                  <Ionicons name="shirt-outline" size={14} color={COLORS.white} />
                  <Text style={styles.heroTagText}>Fresh</Text>
                </View>
                <View style={styles.heroTag}>
                  <Ionicons name="sparkles-outline" size={14} color={COLORS.white} />
                  <Text style={styles.heroTagText}>Clean</Text>
                </View>
              </View>
            </View>
            <Text style={styles.title}>Step into your laundry world</Text>
            <Text style={styles.subtitle}>Sign in to track pickups, washes, and deliveries in one place.</Text>

            <View
              ref={phoneFieldRef}
              style={[styles.inputBox, !!error && styles.inputBoxError]}
              collapsable={false}>
              <Ionicons name="call-outline" size={18} color={COLORS.muted} />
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
                onFocus={() => scrollFieldIntoView(phoneFieldRef)}
              />
            </View>

            <View
              ref={passwordFieldRef}
              style={[styles.inputBox, !!error && styles.inputBoxError]}
              collapsable={false}>
              <Ionicons name="lock-closed-outline" size={18} color={COLORS.muted} />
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
                onFocus={() => scrollFieldIntoView(passwordFieldRef)}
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

          <View style={styles.footer}>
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
                <Text style={styles.ctaText}>Sign In →</Text>
              )}
            </Pressable>

            <View style={styles.loginRow}>
              <Text style={styles.loginPrompt}>New to Sailaundry? </Text>
              <Pressable onPress={onRegisterPress} hitSlop={8}>
                <Text style={styles.loginLink}>Create Account</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </View>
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
  flex: {
    flex: 1,
  },
  bubbleOne: {
    position: 'absolute',
    top: 76,
    right: 24,
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: 'rgba(79,142,247,0.13)',
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.3)',
  },
  bubbleTwo: {
    position: 'absolute',
    top: 140,
    right: 86,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  topBar: {
    paddingHorizontal: 20,
    paddingBottom: 4,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
  },
  backLink: {
    color: COLORS.accent,
    fontSize: 17,
    fontWeight: '600',
  },
  content: {
    paddingHorizontal: 28,
    paddingTop: 44,
  },
  heroCard: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    gap: 8,
  },
  heroLabel: {
    fontSize: 14,
    color: COLORS.white,
    fontWeight: '700',
  },
  heroTags: {
    flexDirection: 'row',
    gap: 8,
  },
  heroTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  heroTagText: {
    fontSize: 12,
    color: COLORS.white,
    fontWeight: '600',
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.white,
    lineHeight: 42,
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
    paddingHorizontal: 16,
    height: 60,
    marginBottom: 12,
    gap: 10,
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
    paddingTop: 24,
  },
  ctaButton: {
    backgroundColor: COLORS.accent,
    height: 58,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  },
  ctaPressed: {
    backgroundColor: COLORS.accentDark,
    shadowOpacity: 0.2,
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
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 10,
  },
  loginPrompt: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.38)',
  },
  loginLink: {
    fontSize: 14,
    color: COLORS.accent,
    fontWeight: '700',
  },
});
