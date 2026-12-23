import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Colors } from '../theme/tokens';
import { SangamLogoMark } from '../components/SangamLogo';

export function SplashScreen({ onFinish }: { onFinish: () => void }) {
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.8));
  const [ringScale] = useState(() => new Animated.Value(0.65));
  const [ringOpacity] = useState(() => new Animated.Value(0.45));
  const [textOpacity] = useState(() => new Animated.Value(0));
  const [textSlide] = useState(() => new Animated.Value(14));
  const [lineScaleX] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 70,
          useNativeDriver: true,
        }),
        Animated.timing(ringScale, {
          toValue: 1.4,
          duration: 850,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0,
          duration: 850,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textSlide, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(lineScaleX, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(550),
    ]).start(() => {
      onFinish();
    });
  }, [lineScaleX, logoOpacity, logoScale, onFinish, ringOpacity, ringScale, textOpacity, textSlide]);

  return (
    <View style={styles.container}>
      <View style={styles.center}>
        <View style={styles.logoWrap}>
          <Animated.View
            style={[
              styles.ring,
              { opacity: ringOpacity, transform: [{ scale: ringScale }] },
            ]}
          />
          <Animated.View
            style={{
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            }}
          >
            <SangamLogoMark size={86} color={Colors.creamGold} />
          </Animated.View>
        </View>

        <Animated.View
          style={{
            alignItems: 'center',
            opacity: textOpacity,
            transform: [{ translateY: textSlide }],
          }}
        >
          <Text style={styles.brand}>Sangam</Text>
          <Animated.View
            style={[
              styles.divider,
              { transform: [{ scaleX: lineScaleX }] },
            ]}
          />
          <Text style={styles.sub}>MATRIMONY</Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.maroonDeep,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
  },
  logoWrap: {
    width: 110,
    height: 110,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ring: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1.5,
    borderColor: Colors.creamGold,
  },
  brand: {
    marginTop: 8,
    fontSize: 36,
    fontWeight: '700',
    color: Colors.creamGold,
    letterSpacing: 0.8,
  },
  divider: {
    width: 56,
    height: 1.5,
    backgroundColor: 'rgba(245,235,214,0.5)',
    marginVertical: 6,
  },
  sub: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.creamLight,
    letterSpacing: 3.2,
  },
});
