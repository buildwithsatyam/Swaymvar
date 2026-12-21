import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { CheckCircle2, FileText, Upload } from 'lucide-react-native';
import { Colors, Radii, Spacing } from '../theme/tokens';
import { useApp } from '../context/AppContext';
import { COMMUNITIES } from '../data/constants';
import { Community, Gender, LookingFor, ManglikStatus } from '../types/models';
import { calculateAgeFromDob, fullNameSchema } from '../utils/validation';
import { LabeledInput, PrimaryButton, SecondaryButton, SelectChip } from '../components/UIPrimitives';
import { LanguageSwitchPill } from '../components/SangamLogo';

const TOTAL_STEPS = 4;

export function OnboardingScreen() {
  const { t, currentUser, completeOnboarding } = useApp();
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState(currentUser.fullName);
  const [dob, setDob] = useState(currentUser.dob);
  const [gender, setGender] = useState<Gender>(currentUser.gender);
  const [lookingFor, setLookingFor] = useState<LookingFor>(currentUser.lookingFor);
  const [community, setCommunity] = useState<Community>(currentUser.community);
  const [birthTime, setBirthTime] = useState(currentUser.birthTime);
  const [birthTimeAccuracy, setBirthTimeAccuracy] = useState<'exact' | 'approximate'>(
    currentUser.birthTimeAccuracy
  );
  const [birthPlace, setBirthPlace] = useState(currentUser.birthPlace);
  const [manglik, setManglik] = useState<ManglikStatus>(currentUser.manglik);
  const [kundaliFile, setKundaliFile] = useState(
    currentUser.kundaliFileName && currentUser.kundaliFileUri
      ? { name: currentUser.kundaliFileName, uri: currentUser.kundaliFileUri }
      : null
  );
  const [error, setError] = useState('');

  const pickKundali = async () => {
    setError('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });
      const file = result.assets?.[0];
      if (!result.canceled && file) {
        setKundaliFile({ name: file.name, uri: file.uri });
      }
    } catch {
      setError('Unable to open your files. Please try again.');
    }
  };

  const handleContinue = () => {
    setError('');
    if (step === 1) {
      const nameCheck = fullNameSchema.safeParse(fullName);
      if (!nameCheck.success) {
        setError(nameCheck.error.issues[0]?.message ?? 'Enter your full name.');
        return;
      }
      const age = calculateAgeFromDob(dob);
      if (age === null) {
        setError('Enter a valid date of birth in YYYY-MM-DD format.');
        return;
      }
      if (age < 18) {
        setError(t.onboarding.under18Error);
        return;
      }
      if (age > 70) {
        setError('Age must be between 18 and 70.');
        return;
      }
    }

    if (step < TOTAL_STEPS) {
      setStep((currentStep) => currentStep + 1);
      return;
    }

    const age = calculateAgeFromDob(dob);
    if (age === null) {
      setStep(1);
      setError('Enter a valid date of birth in YYYY-MM-DD format.');
      return;
    }
    completeOnboarding({
      fullName: fullName.trim(),
      dob,
      age,
      gender,
      lookingFor,
      community,
      birthTime,
      birthTimeAccuracy,
      birthPlace,
      manglik,
      kundaliFileName: kundaliFile?.name,
      kundaliFileUri: kundaliFile?.uri,
    });
  };

  const stepTitles = ['Your details', 'Community', 'Partner preference', 'Birth & kundli'];

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <View style={styles.brandMark}>
            <Text style={styles.brandInitial}>S</Text>
          </View>
          <View style={styles.brandTextWrap}>
            <Text style={styles.brandName}>{t.appName}</Text>
            <Text style={styles.brandCaption}>YOUR STORY, YOUR WAY</Text>
          </View>
          <LanguageSwitchPill />
        </View>

        <Text style={styles.eyebrow}>PROFILE SETUP</Text>
        <Text style={styles.title}>{t.onboarding.title}</Text>
        <Text style={styles.subtitle}>A few simple steps to create a thoughtful profile.</Text>

        <View style={styles.progressRow}>
          {stepTitles.map((label, index) => (
            <View key={label} style={styles.progressItem}>
              <View style={[styles.progressDot, index + 1 <= step && styles.progressDotActive]}>
                {index + 1 < step ? (
                  <CheckCircle2 size={17} color="#FFFFFF" />
                ) : (
                  <Text style={[styles.progressNumber, index + 1 <= step && styles.progressNumberActive]}>
                    {index + 1}
                  </Text>
                )}
              </View>
              <Text style={[styles.progressLabel, index + 1 === step && styles.progressLabelActive]}>
                {label}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardStep}>STEP {step} OF {TOTAL_STEPS}</Text>
          <Text style={styles.cardTitle}>{stepTitles[step - 1]}</Text>
          <Text style={styles.cardDescription}>
            {step === 1 && 'Start with the details that help us introduce you.'}
            {step === 2 && 'Choose the community you would like to connect with.'}
            {step === 3 && 'Tell us who you are hoping to meet.'}
            {step === 4 && 'Add birth details for horoscope matching and attach a kundli.'}
          </Text>

          {step === 1 && (
            <>
              <LabeledInput
                label={t.onboarding.fullName}
                value={fullName}
                onChangeText={(value) => {
                  setFullName(value);
                  setError('');
                }}
                placeholder="e.g. Aarav Singh"
                autoCapitalize="words"
                textContentType="name"
              />
              <LabeledInput
                label={t.onboarding.dob}
                value={dob}
                onChangeText={(value) => {
                  setDob(value);
                  setError('');
                }}
                placeholder="YYYY-MM-DD"
                keyboardType="numbers-and-punctuation"
              />
              <Text style={styles.fieldLabel}>{t.onboarding.gender}</Text>
              <View style={styles.chipRow}>
                <SelectChip
                  label={t.onboarding.male}
                  selected={gender === 'male'}
                  onPress={() => {
                    setGender('male');
                    setLookingFor('bride');
                  }}
                />
                <SelectChip
                  label={t.onboarding.female}
                  selected={gender === 'female'}
                  onPress={() => {
                    setGender('female');
                    setLookingFor('groom');
                  }}
                />
              </View>
            </>
          )}

          {step === 2 && (
            <>
              <Text style={styles.fieldLabel}>{t.onboarding.community}</Text>
              <View style={styles.communityList}>
                {COMMUNITIES.map((item) => {
                  const selected = community === item;
                  return (
                    <TouchableOpacity
                      key={item}
                      onPress={() => setCommunity(item)}
                      activeOpacity={0.8}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      style={[styles.communityOption, selected && styles.communityOptionSelected]}
                    >
                      <View>
                        <Text style={[styles.communityName, selected && styles.communityNameSelected]}>
                          {t.communities[item]}
                        </Text>
                        <Text style={styles.communityHint}>Community / caste</Text>
                      </View>
                      <View style={[styles.radio, selected && styles.radioSelected]}>
                        {selected ? <View style={styles.radioInner} /> : null}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={styles.helperText}>You can review your selection before your profile goes live.</Text>
            </>
          )}

          {step === 3 && (
            <>
              <Text style={styles.fieldLabel}>{t.onboarding.lookingFor}</Text>
              <View style={styles.chipRow}>
                <SelectChip
                  label={t.onboarding.bride}
                  selected={lookingFor === 'bride'}
                  onPress={() => setLookingFor('bride')}
                />
                <SelectChip
                  label={t.onboarding.groom}
                  selected={lookingFor === 'groom'}
                  onPress={() => setLookingFor('groom')}
                />
              </View>
              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>A better match starts with your preferences</Text>
                <Text style={styles.noteText}>You can refine age, location, education and other preferences later.</Text>
              </View>
            </>
          )}

          {step === 4 && (
            <>
              <LabeledInput
                label="Birth time (optional)"
                value={birthTime}
                onChangeText={setBirthTime}
                placeholder="e.g. 08:30 AM"
              />
              <Text style={styles.fieldLabel}>Birth time accuracy</Text>
              <View style={styles.chipRow}>
                {(['exact', 'approximate'] as const).map((value) => (
                  <SelectChip
                    key={value}
                    label={value === 'exact' ? 'Exact' : 'Approximate'}
                    selected={birthTimeAccuracy === value}
                    onPress={() => setBirthTimeAccuracy(value)}
                  />
                ))}
              </View>
              <LabeledInput
                label="Birth place (optional)"
                value={birthPlace}
                onChangeText={setBirthPlace}
                placeholder="City, State"
              />
              <Text style={styles.fieldLabel}>Manglik status</Text>
              <View style={styles.chipRow}>
                {(['no', 'yes', 'partial', 'dont_know'] as ManglikStatus[]).map((value) => (
                  <SelectChip
                    key={value}
                    label={value === 'dont_know' ? "Don't know" : value[0].toUpperCase() + value.slice(1)}
                    selected={manglik === value}
                    onPress={() => setManglik(value)}
                  />
                ))}
              </View>
              <View style={styles.uploadBox}>
                <TouchableOpacity
                  style={styles.uploadAction}
                  onPress={pickKundali}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                >
                  {kundaliFile ? (
                    <FileText size={22} color={Colors.crimsonPrimary} />
                  ) : (
                    <Upload size={22} color={Colors.crimsonPrimary} />
                  )}
                  <View style={styles.uploadCopy}>
                    <Text style={styles.uploadTitle}>
                      {kundaliFile ? kundaliFile.name : 'Add kundli (optional)'}
                    </Text>
                    <Text style={styles.uploadHint}>
                      {kundaliFile ? 'Selected on this device' : 'Choose a PDF or image from your device'}
                    </Text>
                  </View>
                </TouchableOpacity>
                {kundaliFile ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Remove kundli document"
                    onPress={() => setKundaliFile(null)}
                    style={styles.removeFile}
                  >
                    <Text style={styles.removeFileText}>Remove</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              <Text style={styles.helperText}>
                Your kundli selection is kept on this device in this demo. Secure server upload can be connected when backend storage is available.
              </Text>
            </>
          )}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.actions}>
            {step > 1 ? (
              <View style={styles.backAction}>
                <SecondaryButton title={t.common.back} onPress={() => setStep((value) => value - 1)} />
              </View>
            ) : null}
            <View style={styles.continueAction}>
              <PrimaryButton
                title={step === TOTAL_STEPS ? 'Finish profile setup' : 'Continue'}
                onPress={handleContinue}
              />
            </View>
          </View>
          <Text style={styles.privacyNote}>Your details stay private and are only used to build your profile.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.xl, paddingTop: 44, paddingBottom: 36 },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 30 },
  brandMark: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: Colors.crimsonSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandInitial: { color: Colors.crimsonPrimary, fontSize: 24, fontWeight: '800' },
  brandTextWrap: { flex: 1, marginLeft: 10 },
  brandName: { color: Colors.textPrimary, fontSize: 19, fontWeight: '800' },
  brandCaption: { color: Colors.textMuted, fontSize: 9, fontWeight: '700', letterSpacing: 1.2, marginTop: 2 },
  eyebrow: { color: Colors.crimsonPrimary, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: Colors.textPrimary, fontSize: 27, fontWeight: '800', marginTop: 6 },
  subtitle: { color: Colors.textSecondary, fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 24 },
  progressRow: { flexDirection: 'row', marginBottom: 20 },
  progressItem: { flex: 1, alignItems: 'center' },
  progressDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressDotActive: { backgroundColor: Colors.crimsonPrimary, borderColor: Colors.crimsonPrimary },
  progressNumber: { color: Colors.textMuted, fontSize: 12, fontWeight: '700' },
  progressNumberActive: { color: '#FFFFFF' },
  progressLabel: { color: Colors.textMuted, fontSize: 9, marginTop: 6, textAlign: 'center' },
  progressLabelActive: { color: Colors.crimsonPrimary, fontWeight: '700' },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    shadowColor: '#75144F',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  cardStep: { color: Colors.crimsonPrimary, fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  cardTitle: { color: Colors.textPrimary, fontSize: 21, fontWeight: '800', marginTop: 5 },
  cardDescription: { color: Colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 5, marginBottom: 20 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary, marginBottom: 8, marginTop: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  communityList: { gap: 9, marginTop: 3 },
  communityOption: {
    minHeight: 60,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  communityOptionSelected: { borderColor: Colors.crimsonPrimary, backgroundColor: Colors.crimsonSoft },
  communityName: { color: Colors.textPrimary, fontSize: 15, fontWeight: '700' },
  communityNameSelected: { color: Colors.crimsonPrimary },
  communityHint: { color: Colors.textMuted, fontSize: 11, marginTop: 3 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: Colors.border, justifyContent: 'center', alignItems: 'center' },
  radioSelected: { borderColor: Colors.crimsonPrimary },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.crimsonPrimary },
  helperText: { color: Colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: 8, marginBottom: 8 },
  noteBox: { backgroundColor: Colors.crimsonSoft, borderRadius: Radii.md, padding: 14, marginTop: 8 },
  noteTitle: { color: Colors.crimsonPrimary, fontSize: 13, fontWeight: '700' },
  noteText: { color: Colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 4 },
  uploadBox: {
    minHeight: 68,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.crimsonPrimary,
    borderRadius: Radii.md,
    backgroundColor: Colors.crimsonSoft,
    paddingHorizontal: 13,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  uploadCopy: { flex: 1 },
  uploadTitle: { color: Colors.textPrimary, fontSize: 13, fontWeight: '700' },
  uploadHint: { color: Colors.textMuted, fontSize: 11, marginTop: 3 },
  uploadAction: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  removeFile: { paddingVertical: 8, paddingLeft: 5 },
  removeFileText: { color: Colors.crimsonPrimary, fontSize: 11, fontWeight: '700' },
  errorText: { color: Colors.danger, fontSize: 12, marginTop: 6 },
  actions: { flexDirection: 'row', marginTop: 20, gap: 10 },
  backAction: { flex: 0.8 },
  continueAction: { flex: 1.2 },
  privacyNote: { color: Colors.textMuted, fontSize: 10, textAlign: 'center', lineHeight: 15, marginTop: 14 },
});
