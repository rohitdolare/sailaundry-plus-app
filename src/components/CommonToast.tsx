import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

export type CommonToastType = 'success' | 'error';

type Props = {
  visible: boolean;
  type: CommonToastType;
  message: string;
  onHide?: () => void;
  durationMs?: number;
};

export default function CommonToast({
  visible,
  type,
  message,
  onHide,
  durationMs = 1800,
}: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-10)).current;

  useEffect(() => {
    if (!visible) return;
    opacity.setValue(0);
    translateY.setValue(-10);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setTimeout(() => {
        Animated.timing(opacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }).start(() => onHide?.());
      }, durationMs);
    });
  }, [visible, durationMs, onHide, opacity, translateY]);

  if (!visible || !message) return null;

  return (
    <Animated.View
      style={[
        styles.root,
        type === 'success' ? styles.success : styles.error,
        { opacity, transform: [{ translateY }] },
      ]}>
      <Ionicons
        name={type === 'success' ? 'checkmark-circle' : 'alert-circle'}
        size={16}
        color="#fff"
      />
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    marginHorizontal: 20,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 6,
  },
  success: { backgroundColor: 'rgba(22,163,74,0.9)' },
  error: { backgroundColor: 'rgba(229,57,53,0.92)' },
  text: { color: '#fff', fontSize: 12, fontWeight: '700', flex: 1 },
});
