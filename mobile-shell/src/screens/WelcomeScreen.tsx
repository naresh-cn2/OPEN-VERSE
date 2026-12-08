import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

export default function WelcomeScreen({ onGetStarted }: WelcomeScreenProps) {
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 24000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, [spinAnim]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <View style={styles.glowLeft} pointerEvents="none" />
      <View style={styles.glowRight} pointerEvents="none" />

      <View style={styles.header}>
        <Text style={styles.welcomeTo}>WELCOME TO</Text>
        <Text style={styles.wordmark}>
          OPEN-<Text style={styles.wordmarkRed}>VERSE</Text>
        </Text>
        <Text style={styles.tagline}>
          THINK <Text style={styles.dot}>•</Text> SEARCH <Text style={styles.dot}>•</Text> EXECUTE
        </Text>
      </View>

      <View style={styles.centerpiece}>
        <Animated.View style={[styles.orbitalRingOuter, { transform: [{ rotate: spin }] }]} />
        <View style={styles.orbitalRingInner} />
        <Image
          source={require('../assets/openverse-infinity-icon.png')}
          style={styles.emblem}
          resizeMode="contain"
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.headline}>
          One AI Assistant. <Text style={styles.wordmarkRed}>Infinite</Text> Possibilities.
        </Text>
        <Text style={styles.subtitle}>
          Chat with documents, search the web, and execute across your devices.
        </Text>
        <TouchableOpacity style={styles.ctaWrap} onPress={onGetStarted} activeOpacity={0.85}>
          <View style={styles.ctaInner}>
            <Text style={styles.ctaText}>Get Started</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#05070D',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingBottom: 36,
    paddingHorizontal: 24,
  },
  glowLeft: {
    position: 'absolute',
    top: '28%',
    left: -90,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(37, 99, 235, 0.18)',
  },
  glowRight: {
    position: 'absolute',
    top: '34%',
    right: -90,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
  },
  header: {
    alignItems: 'center',
  },
  welcomeTo: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 4,
    marginBottom: 6,
  },
  wordmark: {
    color: '#FAFAFA',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 2,
  },
  wordmarkRed: {
    color: '#EF4444',
  },
  tagline: {
    color: '#A1A1AA',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 3.2,
    marginTop: 8,
  },
  dot: {
    color: '#EF4444',
  },
  centerpiece: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 260,
  },
  orbitalRingOuter: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  orbitalRingInner: {
    position: 'absolute',
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  emblem: {
    width: 170,
    height: 170,
  },
  footer: {
    alignItems: 'center',
  },
  headline: {
    color: '#FAFAFA',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    color: '#A1A1AA',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  ctaWrap: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#2563EB',
    borderRightColor: '#EF4444',
    backgroundColor: 'rgba(9, 13, 24, 0.9)',
  },
  ctaInner: {
    paddingVertical: 15,
    alignItems: 'center',
  },
  ctaText: {
    color: '#FAFAFA',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
