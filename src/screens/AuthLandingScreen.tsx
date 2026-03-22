import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  onSignIn: () => void;
  onCreateAccount: () => void;
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CAROUSEL_HEIGHT = 220;
const H_PADDING = 20;
const SLIDE_WIDTH = SCREEN_WIDTH - H_PADDING * 2;

const SLIDES = [
  {
    image: require('../../assets/images/landing-slide-1.png'),
    label: 'Trusted by families',
    sub: 'Thousands of happy customers across the city',
  },
  {
    image: require('../../assets/images/landing-slide-2.png'),
    label: 'Fresh & folded, delivered',
    sub: 'Neatly cleaned and delivered right to your door',
  },
  {
    image: require('../../assets/images/landing-slide-3.png'),
    label: 'Premium care guaranteed',
    sub: 'Professional-grade cleaning for every garment',
  },
  {
    image: require('../../assets/images/landing-slide-4.png'),
    label: 'Clean laundry, happy home',
    sub: 'We handle laundry so you can focus on what matters',
  },
];

const CYCLING_SUBTITLES = [
  'Pick-up from your door. Delivered fresh.',
  'Shirts, blankets, curtains — we handle it all.',
  'Get notified at every step of your order.',
  'Professional cleaning at your convenience.',
];

const HOW_IT_WORKS = [
  { icon: 'phone-portrait-outline', step: 'Place Order' },
  { icon: 'bicycle-outline', step: 'We Pick Up' },
  { icon: 'checkmark-circle-outline', step: 'Delivered Fresh' },
];

const FEATURES = [
  { icon: 'home-outline', title: 'Doorstep Pickup', sub: 'We come to you — no drop-off trips', color: '#4F8EF7', bg: 'rgba(79,142,247,0.12)' },
  { icon: 'notifications-outline', title: 'Order Updates', sub: 'Get notified at every step of your order', color: '#A78BFA', bg: 'rgba(167,139,250,0.12)' },
  { icon: 'flash-outline', title: 'Fast Turnaround', sub: 'Most orders done in 24–48 hours', color: '#FB923C', bg: 'rgba(251,146,60,0.12)' },
  { icon: 'shirt-outline', title: 'All Item Types', sub: 'Clothes, blankets, curtains & more', color: '#34D399', bg: 'rgba(52,211,153,0.12)' },
];

const STATS = [
  { value: '500+', label: 'Customers' },
  { value: '2000+', label: 'Orders' },
  { value: '4.9★', label: 'Rating' },
];

export default function AuthLandingScreen({ onSignIn, onCreateAccount }: Props) {
  const insets = useSafeAreaInsets();

  // Entrance animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(28)).current;

  // Cycling subtitle
  const [subtitleIndex, setSubtitleIndex] = useState(0);
  const subtitleOpacity = useRef(new Animated.Value(1)).current;

  // Image carousel
  const carouselRef = useRef<ScrollView>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const activeSlideRef = useRef(0);
  const slideTextOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  // Cycling subtitle fade
  useEffect(() => {
    const interval = setInterval(() => {
      Animated.timing(subtitleOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setSubtitleIndex(i => (i + 1) % CYCLING_SUBTITLES.length);
        Animated.timing(subtitleOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }).start();
      });
    }, 2800);
    return () => clearInterval(interval);
  }, [subtitleOpacity]);

  // Auto-advance carousel
  useEffect(() => {
    const interval = setInterval(() => {
      const next = (activeSlideRef.current + 1) % SLIDES.length;
      Animated.timing(slideTextOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        carouselRef.current?.scrollTo({ x: next * SLIDE_WIDTH, animated: true });
        activeSlideRef.current = next;
        setActiveSlide(next);
        Animated.timing(slideTextOpacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }).start();
      });
    }, 3200);
    return () => clearInterval(interval);
  }, [slideTextOpacity]);

  const handleCarouselScroll = (e: { nativeEvent: { contentOffset: { x: number } } }) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / SLIDE_WIDTH);
    if (idx !== activeSlideRef.current) {
      activeSlideRef.current = idx;
      setActiveSlide(idx);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollInner, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}>

        {/* Background glows */}
        <View style={styles.heroGlow} />
        <View style={styles.heroGlow2} />

        {/* ── Brand Row ───────────────────────────── */}
        <Animated.View style={[styles.brandRow, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.brandBadge}>
            <Ionicons name="water-outline" size={24} color={COLORS.accent} />
          </View>
          <Text style={styles.brandName}>Sailaundry<Text style={styles.brandNamePlus}> Plus</Text></Text>
        </Animated.View>

        {/* ── Headline ────────────────────────────── */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <Text style={styles.headline}>Laundry, your way</Text>
          <Animated.Text style={[styles.tagline, { opacity: subtitleOpacity }]}>
            {CYCLING_SUBTITLES[subtitleIndex]}
          </Animated.Text>
        </Animated.View>

        {/* ── Image Carousel ──────────────────────── */}
        <Animated.View style={[styles.carouselWrapper, { opacity: fadeAnim }]}>
          <ScrollView
            ref={carouselRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onMomentumScrollEnd={handleCarouselScroll}
            style={styles.carouselScroll}
            decelerationRate="fast"
            snapToInterval={SLIDE_WIDTH}
            snapToAlignment="start"
            contentContainerStyle={styles.carouselContent}>
            {SLIDES.map((slide, i) => (
              <View key={i} style={styles.slideContainer}>
                <Image source={slide.image} style={styles.slideImage} />
                {/* Dark gradient overlay */}
                <View style={styles.slideOverlay} />
                {/* Slide text */}
                <Animated.View style={[styles.slideTextBlock, { opacity: activeSlide === i ? slideTextOpacity : 0 }]}>
                  <Text style={styles.slideLabel}>{slide.label}</Text>
                  <Text style={styles.slideSub}>{slide.sub}</Text>
                </Animated.View>
                {/* Slide number badge */}
                <View style={styles.slideBadge}>
                  <Text style={styles.slideBadgeText}>{i + 1}/{SLIDES.length}</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Dot indicators */}
          <View style={styles.dotsRow}>
            {SLIDES.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === activeSlide ? styles.dotActive : styles.dotInactive,
                ]}
              />
            ))}
          </View>
        </Animated.View>

        {/* ── How It Works ────────────────────────── */}
        <Animated.View style={[styles.howItWorksSection, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Text style={styles.sectionLabel}>HOW IT WORKS</Text>
          <View style={styles.stepsRow}>
            {HOW_IT_WORKS.map((item, i) => (
              <React.Fragment key={i}>
                <View style={styles.stepChip}>
                  <Ionicons name={item.icon} size={24} color={COLORS.accent} />
                  <Text style={styles.stepLabel}>{item.step}</Text>
                </View>
                {i < HOW_IT_WORKS.length - 1 && (
                  <Ionicons name="chevron-forward" size={16} color={COLORS.mutedLow} style={styles.stepArrow} />
                )}
              </React.Fragment>
            ))}
          </View>
        </Animated.View>

        {/* ── Stats Bar ───────────────────────────── */}
        <Animated.View style={[styles.statsBar, { opacity: fadeAnim }]}>
          {STATS.map((stat, i) => (
            <React.Fragment key={i}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
              {i < STATS.length - 1 && <View style={styles.statDivider} />}
            </React.Fragment>
          ))}
        </Animated.View>

        {/* ── Feature Cards ───────────────────────── */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <Text style={styles.sectionLabel}>WHY SAILAUNDRY</Text>
          <View style={styles.featuresGrid}>
            {FEATURES.map((feature, i) => (
              <View key={i} style={[styles.featureCard, { backgroundColor: feature.bg }]}>
                <View style={[styles.featureIconWrap, { borderColor: `${feature.color}30` }]}>
                  <Ionicons name={feature.icon} size={22} color={feature.color} />
                </View>
                <Text style={[styles.featureTitle, { color: feature.color }]}>{feature.title}</Text>
                <Text style={styles.featureSub}>{feature.sub}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        {/* ── Promo Banner ────────────────────────── */}
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={styles.promoBanner}>
            <View style={styles.promoText}>
              <Text style={styles.promoTitle}>Free pick-up today!</Text>
              <Text style={styles.promoSub}>Place your first order above ₹299 and get free home pick-up.</Text>
            </View>
            <View style={styles.promoIconWrap}>
              <Ionicons name="bicycle-outline" size={30} color={COLORS.green} />
            </View>
          </View>
        </Animated.View>

        {/* ── CTA Footer ──────────────────────────── */}
        <Animated.View style={[styles.ctaSection, { opacity: fadeAnim }]}>
          <Pressable
            onPress={onCreateAccount}
            style={({ pressed }) => [styles.primaryCta, pressed && styles.pressed]}>
            <Text style={styles.primaryCtaText}>Get started free</Text>
            <Ionicons name="chevron-forward" size={22} color={COLORS.white} />
          </Pressable>

          <Pressable
            onPress={onSignIn}
            style={({ pressed }) => [styles.secondaryCta, pressed && styles.pressed]}>
            <Text style={styles.secondaryCtaText}>Already have an account? </Text>
            <Text style={[styles.secondaryCtaText, styles.secondaryCtaLink]}>Sign in</Text>
          </Pressable>

          <Text style={styles.trustNote}>No subscription. Pay per order.</Text>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

const COLORS = {
  dark: '#0F1929',
  card: '#161F2E',
  cardBorder: 'rgba(255,255,255,0.07)',
  accent: '#4F8EF7',
  green: '#34D399',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.5)',
  mutedLow: 'rgba(255,255,255,0.25)',
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.dark,
  },
  scroll: { flex: 1 },
  scrollInner: {
    paddingHorizontal: H_PADDING,
    paddingTop: 8,
  },

  // Background glows
  heroGlow: {
    position: 'absolute',
    top: -40,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(79,142,247,0.1)',
  },
  heroGlow2: {
    position: 'absolute',
    top: 380,
    left: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(52,211,153,0.07)',
  },

  // Brand
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
    marginTop: 12,
  },
  brandBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(79,142,247,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.5,
  },
  brandNamePlus: {
    color: COLORS.accent,
  },

  // Headline
  headline: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.8,
    lineHeight: 40,
    marginBottom: 10,
  },
  tagline: {
    fontSize: 15,
    color: COLORS.muted,
    lineHeight: 22,
    marginBottom: 24,
    minHeight: 22,
  },

  // Carousel
  carouselWrapper: {
    marginBottom: 28,
  },
  carouselScroll: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  carouselContent: {
    gap: 0,
  },
  slideContainer: {
    width: SLIDE_WIDTH,
    height: CAROUSEL_HEIGHT,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  slideImage: {
    width: SLIDE_WIDTH,
    height: CAROUSEL_HEIGHT,
    resizeMode: 'cover',
  },
  slideOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,18,35,0.58)',
    borderRadius: 20,
  },
  slideTextBlock: {
    position: 'absolute',
    bottom: 18,
    left: 18,
    right: 18,
    gap: 4,
  },
  slideLabel: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.3,
  },
  slideSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.65)',
    lineHeight: 17,
  },
  slideBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  slideBadgeText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '600',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 22,
    backgroundColor: COLORS.accent,
  },
  dotInactive: {
    width: 6,
    backgroundColor: COLORS.mutedLow,
  },

  // How it works
  howItWorksSection: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.mutedLow,
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  stepChip: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  stepLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.white,
    textAlign: 'center',
  },
  stepArrow: {
    marginHorizontal: 4,
  },

  // Stats
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingVertical: 18,
    paddingHorizontal: 12,
    marginBottom: 28,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.accent,
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: COLORS.cardBorder,
  },

  // Features
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  featureCard: {
    width: '47%',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 8,
  },
  featureIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  featureSub: {
    fontSize: 12,
    color: COLORS.muted,
    lineHeight: 17,
  },

  // Promo
  promoBanner: {
    backgroundColor: 'rgba(52,211,153,0.1)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.2)',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  promoText: {
    flex: 1,
    gap: 4,
  },
  promoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.green,
  },
  promoSub: {
    fontSize: 12,
    color: 'rgba(52,211,153,0.7)',
    lineHeight: 17,
  },
  promoIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(52,211,153,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },

  // CTA
  ctaSection: {
    gap: 16,
    alignItems: 'center',
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.accent,
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignSelf: 'stretch',
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  primaryCtaText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '700',
  },
  pressed: { opacity: 0.88 },
  secondaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  secondaryCtaText: {
    fontSize: 15,
    color: COLORS.muted,
  },
  secondaryCtaLink: {
    fontWeight: '700',
    color: COLORS.accent,
  },
  trustNote: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.28)',
    marginTop: 4,
  },
});
