import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, Lock, Mail, Phone, ShieldCheck, Users } from 'lucide-react-native';
import { Colors, Radii, Spacing } from '../theme/tokens';
import { useApp } from '../context/AppContext';
import { LanguageSwitchPill, SangamLogoMark } from '../components/SangamLogo';
import { PrimaryButton, SecondaryButton } from '../components/UIPrimitives';
import { emailSchema, indianMobileSchema } from '../utils/validation';
import { apiRequest } from '../services/api';

export function SignInScreen({
  onOtpRequested,
}: {
  onOtpRequested: (
    identifier: string,
    mode: 'mobile' | 'email',
    intent: 'login' | 'register'
  ) => void;
}) {
  const { t } = useApp();
  const [mode, setMode] = useState<'mobile' | 'email'>('mobile');
  const [accountMode, setAccountMode] = useState<'login' | 'register'>('register');
  const [value, setValue] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGetOtp = async () => {
    setError('');
    if (!acceptedTerms) {
      setError('Please accept the Terms of Use and Privacy Policy.');
      return;
    }
    if (mode === 'mobile') {
      const parsed = indianMobileSchema.safeParse(value);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Invalid mobile number');
        return;
      }
      setLoading(true);
      try {
        await apiRequest('/api/auth/request-otp', {
          method: 'POST',
          body: JSON.stringify({ identifier: parsed.data, mode: 'mobile', intent: accountMode }),
        });
        onOtpRequested(parsed.data, 'mobile', accountMode);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Unable to send OTP.');
      } finally {
        setLoading(false);
      }
    } else {
      const parsed = emailSchema.safeParse(value);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Invalid email');
        return;
      }
      setLoading(true);
      try {
        await apiRequest('/api/auth/request-otp', {
          method: 'POST',
          body: JSON.stringify({ identifier: parsed.data, mode: 'email', intent: accountMode }),
        });
        onOtpRequested(parsed.data, 'email', accountMode);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Unable to send OTP.');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.hero}>
        <View style={styles.heroTopRow}>
          <View style={styles.logoBox}>
            <SangamLogoMark size={34} color={Colors.crimsonPrimary} />
          </View>
          <Text style={styles.brandTitle}>
            {t.appName} <Text style={styles.brandSub}>{t.appSub}</Text>
          </Text>
          <LanguageSwitchPill />
        </View>
        <Text style={styles.heroTitle}>A beautiful beginning{'\n'}starts with a hello.</Text>
        <Text style={styles.heroSubtitle}>Meet someone who shares your values and traditions.</Text>
      </View>

      <View style={styles.sheet}>
        <ScrollView
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.accountSwitch}>
            {(['login', 'register'] as const).map((account) => (
              <TouchableOpacity
                key={account}
                onPress={() => setAccountMode(account)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityState={{ selected: accountMode === account }}
                style={[styles.accountTab, accountMode === account && styles.accountTabSelected]}
              >
                <Text style={[styles.accountTabText, accountMode === account && styles.accountTabTextSelected]}>
                  {account === 'login' ? t.auth.login : t.auth.register}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sheetTitle}>
            {accountMode === 'login' ? t.auth.loginHeading : t.auth.registerHeading}
          </Text>
          <Text style={styles.sheetSubtitle}>
            {mode === 'mobile' ? t.auth.subtitleMobile : t.auth.subtitleEmail}
          </Text>

          <Text style={styles.inputLabel}>{mode === 'mobile' ? 'Mobile number' : 'Email address'}</Text>
          <View style={[styles.inputBox, error ? styles.inputBoxError : null]}>
            {mode === 'mobile' ? (
              <>
                <View style={styles.countryCode}>
                  <Text style={styles.countryCodeText}>+91</Text>
                </View>
                <View style={styles.dividerV} />
                <TextInput
                  value={value}
                  onChangeText={(txt) => {
                    setValue(txt.replace(/\D/g, '').slice(0, 10));
                    setError('');
                  }}
                  placeholder={t.auth.mobilePlaceholder}
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="phone-pad"
                  maxLength={10}
                  style={styles.textInput}
                />
              </>
            ) : (
              <TextInput
                value={value}
                onChangeText={(txt) => {
                  setValue(txt);
                  setError('');
                }}
                placeholder={t.auth.emailPlaceholder}
                placeholderTextColor={Colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                style={[styles.textInput, { paddingLeft: 14 }]}
              />
            )}
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity
            style={styles.termsRow}
            onPress={() => setAcceptedTerms((v) => !v)}
            activeOpacity={0.8}
          >
            <View style={[styles.checkbox, acceptedTerms && styles.checkboxChecked]}>
              {acceptedTerms ? <Check size={12} color="#FFF" /> : null}
            </View>
            <Text style={styles.termsText}>{t.auth.termsConsent}</Text>
          </TouchableOpacity>

          <PrimaryButton
            title={accountMode === 'register' ? 'Create account with OTP' : 'Log in with OTP'}
            onPress={handleGetOtp}
            loading={loading}
          />

          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>{t.auth.or}</Text>
            <View style={styles.orLine} />
          </View>

          <SecondaryButton
            title={mode === 'mobile' ? t.auth.continueEmail : t.auth.continueMobile}
            icon={
              mode === 'mobile' ? (
                <Mail size={17} color={Colors.crimsonPrimary} />
              ) : (
                <Phone size={17} color={Colors.crimsonPrimary} />
              )
            }
            onPress={() => {
              setMode(mode === 'mobile' ? 'email' : 'mobile');
              setValue('');
              setError('');
            }}
          />

          <View style={styles.badgesRow}>
            <View style={styles.badgeItem}>
              <ShieldCheck size={20} color={Colors.crimsonPrimary} />
              <Text style={styles.badgeLabel}>{t.auth.badgeVerified}</Text>
            </View>
            <View style={styles.badgeSep} />
            <View style={styles.badgeItem}>
              <Users size={20} color={Colors.crimsonPrimary} />
              <Text style={styles.badgeLabel}>{t.auth.badgeCommunity}</Text>
            </View>
            <View style={styles.badgeSep} />
            <View style={styles.badgeItem}>
              <Lock size={20} color={Colors.crimsonPrimary} />
              <Text style={styles.badgeLabel}>{t.auth.badgeSafe}</Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  hero: {
    paddingTop: 48,
    paddingHorizontal: Spacing.xl,
    paddingBottom: 30,
    backgroundColor: Colors.surface,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.crimsonSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    flex: 1,
    marginLeft: 10,
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  brandSub: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.crimsonPrimary,
  },
  heroTitle: {
    color: Colors.textPrimary,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '800',
    marginTop: 22,
  },
  heroSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 6,
  },
  sheet: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.sheet,
    borderTopRightRadius: Radii.sheet,
    marginTop: -14,
    overflow: 'hidden',
  },
  sheetContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: 22,
    paddingBottom: 20,
  },
  accountSwitch: {
    flexDirection: 'row',
    padding: 4,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radii.md,
    marginBottom: 20,
  },
  accountTab: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.sm,
  },
  accountTabSelected: {
    backgroundColor: Colors.surface,
    shadowColor: '#75144F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 2,
  },
  accountTabText: {
    color: Colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  accountTabTextSelected: {
    color: Colors.crimsonPrimary,
    fontWeight: '800',
  },
  sheetTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'left',
  },
  sheetSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'left',
    marginTop: 5,
    marginBottom: 18,
  },
  inputLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
  },
  inputBox: {
    minHeight: 50,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputBoxError: {
    borderColor: Colors.danger,
  },
  countryCode: {
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  countryCodeText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  dividerV: {
    width: 1,
    height: 22,
    backgroundColor: Colors.border,
  },
  textInput: {
    flex: 1,
    paddingHorizontal: 12,
    fontSize: 15,
    color: Colors.textPrimary,
    minHeight: 48,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 12,
    marginTop: 4,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 16,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: Colors.crimsonPrimary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  checkboxChecked: {
    backgroundColor: Colors.crimsonPrimary,
  },
  termsText: {
    flex: 1,
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 15,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 14,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  orText: {
    marginHorizontal: 10,
    fontSize: 12,
    color: Colors.textMuted,
  },
  badgesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 18,
  },
  badgeItem: {
    flex: 1,
    alignItems: 'center',
  },
  badgeSep: {
    width: 1,
    height: 30,
    backgroundColor: Colors.border,
  },
  badgeLabel: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
    lineHeight: 14,
  },
});
