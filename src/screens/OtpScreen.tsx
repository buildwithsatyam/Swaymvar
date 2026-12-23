import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { Colors, Radii, Spacing } from '../theme/tokens';
import { useApp } from '../context/AppContext';
import { PrimaryButton } from '../components/UIPrimitives';

export function OtpScreen({
  identifier,
  mode,
  intent,
  onBack,
}: {
  identifier: string;
  mode: 'mobile' | 'email';
  intent: 'login' | 'register';
  onBack: () => void;
}) {
  const { t, signInWithOtp } = useApp();
  const [otp, setOtp] = useState('');
  const [timer, setTimer] = useState(30);
  const [error, setError] = useState('');

  useEffect(() => {
    if (timer <= 0) return;
    const id = setInterval(() => setTimer((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [timer]);

  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    if (otp.trim().length !== 6) {
      setError('Enter the 6-digit OTP.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await signInWithOtp(identifier, mode, intent, otp);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to verify OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn} accessibilityRole="button">
        <ArrowLeft size={22} color={Colors.textPrimary} />
      </TouchableOpacity>

      <Text style={styles.title}>{t.auth.otpTitle}</Text>
      <Text style={styles.subtitle}>
        {t.auth.otpSentTo} {mode === 'mobile' ? `+91 ${identifier}` : identifier}
      </Text>

      <TextInput
        value={otp}
        onChangeText={(txt) => {
          setOtp(txt.replace(/\D/g, '').slice(0, 6));
          setError('');
        }}
        placeholder="• • • • • •"
        placeholderTextColor={Colors.textMuted}
        keyboardType="number-pad"
        maxLength={6}
        style={styles.otpInput}
      />

      <Text style={styles.hint}>{t.auth.demoOtpHint}</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <PrimaryButton title={t.auth.verifyOtp} onPress={handleVerify} loading={loading} />

      <View style={styles.resendWrap}>
        {timer > 0 ? (
          <Text style={styles.resendWait}>
            {t.auth.resendIn} {timer}s
          </Text>
        ) : (
          <TouchableOpacity onPress={() => setTimer(30)}>
            <Text style={styles.resendLink}>{t.auth.resendNow}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: 56,
    paddingHorizontal: Spacing.xl,
  },
  backBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 6,
    marginBottom: 24,
  },
  otpInput: {
    height: 56,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 10,
    color: Colors.textPrimary,
  },
  hint: {
    marginTop: 10,
    marginBottom: 20,
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  error: {
    color: Colors.danger,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 12,
  },
  resendWrap: {
    marginTop: 20,
    alignItems: 'center',
  },
  resendWait: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  resendLink: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.crimsonPrimary,
  },
});
