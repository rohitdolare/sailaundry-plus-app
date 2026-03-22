import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useScrollFieldAboveKeyboard } from '../hooks/useScrollFieldAboveKeyboard';
import { ApiRequestError } from '../services/apiClient';
import { RegisteredUser, registerCustomer } from '../services/customerService';

type Props = {
  onSuccess?: (user: RegisteredUser) => void;
  onLoginPress?: () => void;
  /** From step 0, return to the auth landing screen. */
  onBackToLanding?: () => void;
};

const STEPS = [
  {
    step: 1,
    emoji: '🧺',
    question: "What's your\nname?",
    hint: 'Your laundry profile starts with your name.',
    placeholder: 'Full name',
    field: 'name' as const,
    keyboardType: 'default' as const,
    secure: false,
    autoCapitalize: 'words' as const,
  },
  {
    step: 2,
    emoji: '🫧',
    question: 'Your phone\nnumber?',
    hint: 'This links your pickup and delivery updates.',
    placeholder: '10-digit mobile number',
    field: 'phone' as const,
    keyboardType: 'phone-pad' as const,
    secure: false,
    autoCapitalize: 'none' as const,
  },
  {
    step: 3,
    emoji: '🧼',
    question: 'Create a\npassword',
    hint: 'Keep it strong so your account stays safe.',
    placeholder: 'Password',
    field: 'password' as const,
    keyboardType: 'default' as const,
    secure: true,
    autoCapitalize: 'none' as const,
  },
];

export default function RegisterScreen({ onSuccess, onLoginPress, onBackToLanding }: Props) {
  const insets = useSafeAreaInsets();
  const keyboardHeightRef = useRef(0);
  const inputFieldRef = useRef<View>(null);
  const { scrollRef, onScroll, scrollFieldIntoView } = useScrollFieldAboveKeyboard({
    keyboardHeightRef,
  });

  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ name: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [keyboardPad, setKeyboardPad] = useState(0);

  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const inputRef = useRef<TextInput>(null);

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

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const animateProgress = (toStep: number) => {
    Animated.timing(progressAnim, {
      toValue: toStep / STEPS.length,
      duration: 400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  const slideToNext = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -32,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      slideAnim.setValue(40);
      setStep(s => s + 1);
      setError('');
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        inputRef.current?.focus();
      });
    });
  };

  const slideBack = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 140, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 32, duration: 160, useNativeDriver: true }),
    ]).start(() => {
      slideAnim.setValue(-40);
      setStep(s => s - 1);
      setError('');
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => inputRef.current?.focus());
    });
  };

  const validate = () => {
    const val = values[current.field].trim();
    if (!val) {
      setError('This field is required.');
      return false;
    }
    if (current.field === 'name' && val.length < 2) {
      setError('Name must be at least 2 characters.');
      return false;
    }
    if (current.field === 'phone' && val.replace(/\D/g, '').length < 10) {
      setError('Enter a valid 10-digit phone number.');
      return false;
    }
    if (current.field === 'password' && val.length < 8) {
      setError('Password must be at least 8 characters.');
      return false;
    }
    return true;
  };

  const handleContinue = async () => {
    if (!validate()) return;
    if (!isLast) {
      animateProgress(step + 1);
      slideToNext();
      return;
    }

    setLoading(true);
    try {
      const data = await registerCustomer({
        name: values.name.trim(),
        phone: values.phone.trim(),
        password: values.password,
      });
      animateProgress(STEPS.length);
      onSuccess?.(data.user);
    } catch (err) {
      console.error('[RegisterScreen] register error', err);
      if (err instanceof ApiRequestError) {
        if (err.code === 'PHONE_ALREADY_EXISTS') {
          animateProgress(1);
          setStep(1);
          setError('This phone number is already registered.');
        } else if (err.code === 'WEAK_PASSWORD') {
          setError(err.message);
        } else {
          setError(err.message || 'Something went wrong.');
        }
      } else {
        setError('Network error. Check your connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step === 0) {
      onBackToLanding?.();
      return;
    }
    animateProgress(step - 1);
    slideBack();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <View style={styles.bubbleOne} pointerEvents="none" />
      <View style={styles.bubbleTwo} pointerEvents="none" />

      {/* Top progress bar */}
      <View style={styles.progressTrack}>
        <Animated.View
          style={[
            styles.progressFill,
            {
              width: progressAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>

      {/* Nav row */}
      <View style={styles.navRow}>
        <Pressable
          onPress={handleBack}
          hitSlop={12}
          style={[
            styles.backButton,
            step === 0 && !onBackToLanding && styles.backButtonHidden,
          ]}>
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
        <Text style={styles.stepCounter}>{step + 1} / {STEPS.length}</Text>
      </View>

      <View style={styles.flex}>
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 + keyboardPad }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          onScroll={onScroll}
          scrollEventThrottle={16}>
          <Animated.View
            style={[
              styles.stepContent,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}>
            <View style={styles.worldBanner}>
              <View style={styles.worldIcon}>
                <Text style={styles.worldIconText}>🌊</Text>
              </View>
              <Text style={styles.worldTitle}>Welcome to Sailaundry World</Text>
              <Text style={styles.worldSubtitle}>Create your account and start clean, effortless laundry care.</Text>
            </View>

            {/* Emoji pill */}
            <View style={styles.emojiPill}>
              <Text style={styles.emojiPillText}>{current.emoji}</Text>
            </View>

            {/* Question */}
            <Text style={styles.question}>{current.question}</Text>
            <Text style={styles.hint}>{current.hint}</Text>

            {/* Input */}
            <View
              ref={inputFieldRef}
              style={[styles.inputBox, !!error && styles.inputBoxError]}
              collapsable={false}>
              <TextInput
                ref={inputRef}
                style={styles.inputText}
                placeholder={current.placeholder}
                placeholderTextColor={COLORS.muted}
                value={values[current.field]}
                onChangeText={v => {
                  setValues(prev => ({ ...prev, [current.field]: v }));
                  if (error) setError('');
                }}
                keyboardType={current.keyboardType}
                secureTextEntry={current.secure && !passwordVisible}
                autoCapitalize={current.autoCapitalize}
                autoFocus
                returnKeyType={isLast ? 'done' : 'next'}
                onSubmitEditing={handleContinue}
                onFocus={() => scrollFieldIntoView(inputFieldRef)}
              />
              {current.secure ? (
                <Pressable onPress={() => setPasswordVisible(v => !v)} hitSlop={10}>
                  <Text style={styles.eyeBtn}>{passwordVisible ? '🙈' : '👁️'}</Text>
                </Pressable>
              ) : null}
            </View>

            {/* Inline error */}
            {error ? (
              <View style={styles.errorRow}>
                <Text style={styles.errorDot}>●</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
          </Animated.View>

          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.ctaButton,
                pressed && styles.ctaPressed,
                loading && styles.ctaDisabled,
              ]}
              onPress={handleContinue}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.ctaText}>
                  {isLast ? 'Create Account →' : 'Continue →'}
                </Text>
              )}
            </Pressable>

            {step === 0 ? (
              <View style={styles.loginRow}>
                <Text style={styles.loginPrompt}>Already have an account? </Text>
                <Pressable onPress={onLoginPress} hitSlop={8}>
                  <Text style={styles.loginLink}>Sign In</Text>
                </Pressable>
              </View>
            ) : null}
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
  accentLight: '#EBF2FF',
  white: '#FFFFFF',
  offWhite: '#F7F9FF',
  text: '#0F1929',
  muted: '#8FA3BF',
  error: '#E53935',
  errorBg: '#FFF0F0',
  success: '#16A34A',
  progress: '#4F8EF7',
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.dark,
  },
  bubbleOne: {
    position: 'absolute',
    top: 84,
    right: 20,
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: 'rgba(79,142,247,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.25)',
  },
  bubbleTwo: {
    position: 'absolute',
    top: 170,
    right: 96,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  flex: {
    flex: 1,
  },
  progressTrack: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  progressFill: {
    height: 3,
    backgroundColor: COLORS.progress,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 4,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonHidden: {
    opacity: 0,
  },
  backArrow: {
    fontSize: 20,
    color: COLORS.white,
    lineHeight: 24,
  },
  stepCounter: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.4)',
    fontWeight: '600',
    letterSpacing: 1,
  },
  stepContent: {
    paddingHorizontal: 28,
    paddingTop: 24,
  },
  worldBanner: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 20,
  },
  worldIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(79,142,247,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  worldIconText: {
    fontSize: 18,
  },
  worldTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 2,
  },
  worldSubtitle: {
    fontSize: 12,
    lineHeight: 17,
    color: 'rgba(255,255,255,0.7)',
  },
  emojiPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(79,142,247,0.15)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.25)',
  },
  emojiPillText: {
    fontSize: 28,
  },
  question: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.white,
    lineHeight: 44,
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  hint: {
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
    marginTop: 10,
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
