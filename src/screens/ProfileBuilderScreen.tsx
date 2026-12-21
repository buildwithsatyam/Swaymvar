import React, { useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, Camera, FileText, Lock, Trash2, Upload } from 'lucide-react-native';
import { Colors, Radii, Spacing } from '../theme/tokens';
import { useApp } from '../context/AppContext';
import {
  DIET_LABELS,
  EDUCATION_LABELS,
  MARITAL_LABELS,
  OCCUPATION_LABELS,
} from '../data/constants';
import {
  DietType,
  EducationLevel,
  FamilyStatus,
  FamilyType,
  HabitFrequency,
  ManglikStatus,
  MaritalStatus,
  OccupationType,
} from '../types/models';
import { aboutMeSchema, formatHeightCmAndFeet } from '../utils/validation';
import { LabeledInput, PrimaryButton, SecondaryButton, SelectChip } from '../components/UIPrimitives';

const TOTAL_STEPS = 9;
const STEP_TITLES = [
  'Basics',
  'Birth Details',
  'Education & Career',
  'Family',
  'Lifestyle',
  'About Me',
  'Photos (1–6)',
  'Partner Preferences',
  'Age Verification',
];

export function ProfileBuilderScreen({
  onBack,
  onGoToVerification,
}: {
  onBack: () => void;
  onGoToVerification: () => void;
}) {
  const { currentUser, updateProfile, t } = useApp();
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [pendingPhotoUri, setPendingPhotoUri] = useState<string | null>(null);

  const isApproved = currentUser.ageVerified;

  const pickPhoto = async () => {
    if (currentUser.photos.length >= 6) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError('Photo library permission is needed to upload photos.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setPendingPhotoUri(res.assets[0].uri);
      setError('');
    }
  };

  const pickKundali = async () => {
    setError('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });
      const file = result.assets?.[0];
      if (!result.canceled && file) {
        updateProfile({ kundaliFileName: file.name, kundaliFileUri: file.uri });
      }
    } catch {
      setError('Unable to open your files. Please try again.');
    }
  };

  const handleSavePendingPhoto = () => {
    if (!pendingPhotoUri) return;
    updateProfile({ photos: [...currentUser.photos, pendingPhotoUri] });
    setPendingPhotoUri(null);
  };

  const handleNext = () => {
    setError('');
    if (step === 6) {
      const check = aboutMeSchema.safeParse(currentUser.aboutMe);
      if (!check.success) {
        setError(check.error.issues[0]?.message ?? 'Invalid About Me text');
        return;
      }
    }
    if (step < TOTAL_STEPS) {
      setStep((s) => s + 1);
    } else {
      onGoToVerification();
    }
  };

  return (
    <View style={styles.root}>
      {/* Header + Progress Bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ArrowLeft size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>
            Step {step} of {TOTAL_STEPS}: {STEP_TITLES[step - 1]}
          </Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${(step / TOTAL_STEPS) * 100}%` }]} />
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {step === 1 && (
          <View>
            {isApproved && (
              <View style={styles.lockNotice}>
                <Lock size={14} color={Colors.warning} />
                <Text style={styles.lockText}>
                  Community, DOB and Gender are locked after age verification.
                </Text>
              </View>
            )}
            <LabeledInput
              label="Full Name"
              value={currentUser.fullName}
              onChangeText={(v) => updateProfile({ fullName: v })}
            />
            <Text style={styles.label}>Height: {formatHeightCmAndFeet(currentUser.heightCm)}</Text>
            <View style={styles.chipRow}>
              {[155, 160, 165, 170, 173, 178, 183].map((h) => (
                <SelectChip
                  key={h}
                  label={formatHeightCmAndFeet(h)}
                  selected={currentUser.heightCm === h}
                  onPress={() => updateProfile({ heightCm: h })}
                />
              ))}
            </View>
            <Text style={styles.label}>Marital Status</Text>
            <View style={styles.chipRow}>
              {(Object.keys(MARITAL_LABELS) as MaritalStatus[]).map((m) => (
                <SelectChip
                  key={m}
                  label={MARITAL_LABELS[m]}
                  selected={currentUser.maritalStatus === m}
                  onPress={() => updateProfile({ maritalStatus: m })}
                />
              ))}
            </View>
          </View>
        )}

        {step === 2 && (
          <View>
            <LabeledInput
              label="Birth Time (HH:MM, 24-hour)"
              value={currentUser.birthTime}
              onChangeText={(v) => updateProfile({ birthTime: v })}
              placeholder="e.g. 08:30"
            />
            <Text style={styles.label}>Birth Time Accuracy</Text>
            <View style={styles.chipRow}>
              {(['exact', 'approximate'] as const).map((acc) => (
                <SelectChip
                  key={acc}
                  label={acc === 'exact' ? 'Exact' : 'Approximate'}
                  selected={currentUser.birthTimeAccuracy === acc}
                  onPress={() => updateProfile({ birthTimeAccuracy: acc })}
                />
              ))}
            </View>
            <LabeledInput
              label="Birth Place (City, State)"
              value={currentUser.birthPlace}
              onChangeText={(v) => updateProfile({ birthPlace: v })}
              placeholder="e.g. Patna, Bihar"
            />
            <Text style={styles.label}>Manglik Status</Text>
            <View style={styles.chipRow}>
              {(['no', 'yes', 'partial', 'dont_know'] as ManglikStatus[]).map((m) => (
                <SelectChip
                  key={m}
                  label={m === 'dont_know' ? "Don't know" : m.toUpperCase()}
                  selected={currentUser.manglik === m}
                  onPress={() => updateProfile({ manglik: m })}
                />
              ))}
            </View>
            <Text style={styles.label}>Kundli (Optional)</Text>
            <TouchableOpacity style={styles.kundaliBox} onPress={pickKundali} activeOpacity={0.8}>
              {currentUser.kundaliFileName ? (
                <FileText size={20} color={Colors.crimsonPrimary} />
              ) : (
                <Upload size={20} color={Colors.crimsonPrimary} />
              )}
              <Text style={styles.kundaliText} numberOfLines={2}>
                {currentUser.kundaliFileName ?? 'Select a kundli PDF or image'}
              </Text>
            </TouchableOpacity>
            <Text style={styles.kundaliNote}>
              Stored on this device in this demo; connect backend storage for secure server upload.
            </Text>
          </View>
        )}

        {step === 3 && (
          <View>
            <Text style={styles.label}>Highest Education</Text>
            <View style={styles.chipRow}>
              {(Object.keys(EDUCATION_LABELS) as EducationLevel[]).map((ed) => (
                <SelectChip
                  key={ed}
                  label={EDUCATION_LABELS[ed]}
                  selected={currentUser.highestEducation === ed}
                  onPress={() => updateProfile({ highestEducation: ed })}
                />
              ))}
            </View>
            <LabeledInput
              label="Education Detail"
              value={currentUser.educationDetail}
              onChangeText={(v) => updateProfile({ educationDetail: v })}
              placeholder="e.g. B.Tech CSE, MBA Finance"
            />
            <Text style={styles.label}>Occupation</Text>
            <View style={styles.chipRow}>
              {(Object.keys(OCCUPATION_LABELS) as OccupationType[]).map((occ) => (
                <SelectChip
                  key={occ}
                  label={OCCUPATION_LABELS[occ]}
                  selected={currentUser.occupation === occ}
                  onPress={() => updateProfile({ occupation: occ })}
                />
              ))}
            </View>
            <LabeledInput
              label="Employer / Business (Optional)"
              value={currentUser.employerOrBusiness ?? ''}
              onChangeText={(v) => updateProfile({ employerOrBusiness: v })}
            />
          </View>
        )}

        {step === 4 && (
          <View>
            <Text style={styles.label}>Family Type</Text>
            <View style={styles.chipRow}>
              {(['nuclear', 'joint'] as FamilyType[]).map((ft) => (
                <SelectChip
                  key={ft}
                  label={ft === 'nuclear' ? 'Nuclear' : 'Joint'}
                  selected={currentUser.familyType === ft}
                  onPress={() => updateProfile({ familyType: ft })}
                />
              ))}
            </View>
            <Text style={styles.label}>Family Status</Text>
            <View style={styles.chipRow}>
              {(['middle_class', 'upper_middle_class', 'affluent'] as FamilyStatus[]).map((fs) => (
                <SelectChip
                  key={fs}
                  label={fs.replace(/_/g, ' ')}
                  selected={currentUser.familyStatus === fs}
                  onPress={() => updateProfile({ familyStatus: fs })}
                />
              ))}
            </View>
            <LabeledInput
              label="Native Place (City, State)"
              value={currentUser.nativePlace}
              onChangeText={(v) => updateProfile({ nativePlace: v })}
              placeholder="e.g. Muzaffarpur, Bihar"
            />
            <LabeledInput
              label="Current City"
              value={currentUser.currentCity}
              onChangeText={(v) => updateProfile({ currentCity: v })}
              placeholder="e.g. Patna"
            />
            <LabeledInput
              label="Current State"
              value={currentUser.currentState}
              onChangeText={(v) => updateProfile({ currentState: v })}
              placeholder="e.g. Bihar"
            />
          </View>
        )}

        {step === 5 && (
          <View>
            <Text style={styles.label}>Diet</Text>
            <View style={styles.chipRow}>
              {(Object.keys(DIET_LABELS) as DietType[]).map((d) => (
                <SelectChip
                  key={d}
                  label={DIET_LABELS[d]}
                  selected={currentUser.diet === d}
                  onPress={() => updateProfile({ diet: d })}
                />
              ))}
            </View>
            <Text style={styles.label}>Smoking</Text>
            <View style={styles.chipRow}>
              {(['never', 'occasionally', 'regularly'] as HabitFrequency[]).map((h) => (
                <SelectChip
                  key={h}
                  label={h}
                  selected={currentUser.smoking === h}
                  onPress={() => updateProfile({ smoking: h })}
                />
              ))}
            </View>
            <Text style={styles.label}>Drinking</Text>
            <View style={styles.chipRow}>
              {(['never', 'occasionally', 'regularly'] as HabitFrequency[]).map((h) => (
                <SelectChip
                  key={h}
                  label={h}
                  selected={currentUser.drinking === h}
                  onPress={() => updateProfile({ drinking: h })}
                />
              ))}
            </View>
          </View>
        )}

        {step === 6 && (
          <View>
            <LabeledInput
              label="About Me (50–1000 chars; no phone numbers, emails or links)"
              value={currentUser.aboutMe}
              onChangeText={(v) => updateProfile({ aboutMe: v })}
              multiline
              maxLength={1000}
              placeholder="Write about your personality, family values, and interests..."
            />
            <Text style={styles.charCount}>{currentUser.aboutMe.length} / 1000</Text>
          </View>
        )}

        {step === 7 && (
          <View>
            <Text style={styles.infoNote}>
              Add 1 to 6 clear photos. Face must be visible in the main photo. New photos go through moderation.
            </Text>
            <View style={styles.photoGrid}>
              {currentUser.photos.map((uri, idx) => (
                <View key={uri + idx} style={styles.photoBox}>
                  <Image source={{ uri }} style={styles.photoImg} />
                  <TouchableOpacity
                    style={styles.removePhoto}
                    onPress={() =>
                      updateProfile({
                        photos: currentUser.photos.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <Trash2 size={14} color="#FFF" />
                  </TouchableOpacity>
                </View>
              ))}
              {currentUser.photos.length < 6 && (
                <TouchableOpacity style={styles.addPhotoBox} onPress={pickPhoto}>
                  <Camera size={24} color={Colors.crimsonPrimary} />
                  <Text style={styles.addPhotoText}>Add Photo</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {step === 8 && (
          <View>
            <Text style={styles.label}>
              Preferred Age Range: {currentUser.preferences.ageMin} – {currentUser.preferences.ageMax} yrs
            </Text>
            <View style={styles.chipRow}>
              {[
                { label: '21–26', min: 21, max: 26 },
                { label: '24–30', min: 24, max: 30 },
                { label: '27–34', min: 27, max: 34 },
              ].map((r) => (
                <SelectChip
                  key={r.label}
                  label={r.label}
                  selected={
                    currentUser.preferences.ageMin === r.min &&
                    currentUser.preferences.ageMax === r.max
                  }
                  onPress={() =>
                    updateProfile({
                      preferences: { ...currentUser.preferences, ageMin: r.min, ageMax: r.max },
                    })
                  }
                />
              ))}
            </View>
            <LabeledInput
              label="Partner Expectations (Optional, max 500 chars)"
              value={currentUser.preferences.expectationsNote}
              onChangeText={(v) =>
                updateProfile({
                  preferences: { ...currentUser.preferences, expectationsNote: v },
                })
              }
              multiline
              maxLength={500}
            />
          </View>
        )}

        {step === 9 && (
          <View style={styles.verifyCard}>
            <Text style={styles.verifyTitle}>Ready for Age Verification</Text>
            <Text style={styles.infoNote}>
              Every profile must pass manual admin age verification (18+) before appearing in search or sending interests.
            </Text>
            <PrimaryButton title="Go to Age Verification" onPress={onGoToVerification} />
          </View>
        )}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {step < 9 && (
          <View style={styles.navBtns}>
            {step > 1 && (
              <View style={{ flex: 1, marginRight: 10 }}>
                <SecondaryButton title={t.common.back} onPress={() => setStep((s) => s - 1)} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <PrimaryButton title={t.common.next} onPress={handleNext} />
            </View>
          </View>
        )}
      </ScrollView>

      {/* Preview & Save Photo Modal */}
      <Modal visible={Boolean(pendingPhotoUri)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Save Photo</Text>
            {pendingPhotoUri ? (
              <Image source={{ uri: pendingPhotoUri }} style={styles.previewImg} resizeMode="cover" />
            ) : null}
            <View style={styles.modalBtnRow}>
              <View style={{ flex: 1 }}>
                <SecondaryButton title={t.common.cancel} onPress={() => setPendingPhotoUri(null)} />
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton title={t.common.save} onPress={handleSavePendingPhoto} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingTop: 48,
    paddingHorizontal: Spacing.lg,
    paddingBottom: 14,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: { width: 40, height: 44, justifyContent: 'center' },
  headerTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, marginBottom: 6 },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: { height: 6, backgroundColor: Colors.crimsonPrimary },
  content: { padding: Spacing.xl, paddingBottom: 48 },
  label: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 8, marginTop: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  lockNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.warningSoft,
    padding: 12,
    borderRadius: Radii.md,
    marginBottom: 14,
  },
  lockText: { flex: 1, fontSize: 12, color: Colors.warning },
  charCount: { fontSize: 12, color: Colors.textMuted, textAlign: 'right', marginTop: -6 },
  kundaliBox: {
    minHeight: 54,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.crimsonPrimary,
    backgroundColor: Colors.crimsonSoft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  kundaliText: { flex: 1, fontSize: 12, fontWeight: '600', color: Colors.crimsonPrimary },
  kundaliNote: { fontSize: 11, color: Colors.textMuted, lineHeight: 15, marginTop: 6 },
  infoNote: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19, marginBottom: 16 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  photoBox: { width: 100, height: 124, borderRadius: Radii.md, overflow: 'hidden' },
  photoImg: { width: '100%', height: '100%' },
  removePhoto: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addPhotoBox: {
    width: 100,
    height: 124,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.crimsonPrimary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.crimsonSoft,
  },
  addPhotoText: { fontSize: 12, fontWeight: '600', color: Colors.crimsonPrimary, marginTop: 6 },
  verifyCard: {
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  verifyTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, marginBottom: 8 },
  errorText: { color: Colors.danger, fontSize: 13, marginTop: 8, marginBottom: 8 },
  navBtns: { flexDirection: 'row', marginTop: 20 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, marginBottom: 16 },
  previewImg: {
    width: 220,
    height: 220,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surfaceMuted,
    marginBottom: 20,
  },
  modalBtnRow: { flexDirection: 'row', gap: 12, width: '100%' },
});
