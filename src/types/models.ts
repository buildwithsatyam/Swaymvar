export type Community = 'Bhumihar' | 'Rajput' | 'Brahmin' | 'Baniya';
export type Gender = 'male' | 'female';
export type LookingFor = 'bride' | 'groom';
export type AccountStatus = 'onboarding' | 'pending_verification' | 'active' | 'suspended' | 'deleted';
export type ProfileState = 'draft' | 'pending_verification' | 'live' | 'hidden' | 'suspended' | 'deleted';
export type VerificationStatus = 'not_submitted' | 'submitted' | 'in_review' | 'approved' | 'reupload_requested' | 'rejected';

export type ManglikStatus = 'yes' | 'no' | 'partial' | 'dont_know';
export type MaritalStatus = 'never_married' | 'divorced' | 'widowed' | 'annulled';
export type ChildrenStatus = 'none' | 'living_with_me' | 'not_living_with_me';
export type DietType = 'vegetarian' | 'eggetarian' | 'non_vegetarian' | 'vegan';
export type HabitFrequency = 'never' | 'occasionally' | 'regularly';
export type EducationLevel = 'below_graduation' | 'graduate' | 'postgraduate' | 'doctorate' | 'professional';
export type OccupationType =
  | 'private_job'
  | 'government_job'
  | 'business'
  | 'self_employed'
  | 'doctor'
  | 'engineer'
  | 'defence'
  | 'not_working'
  | 'student';
export type IncomeRange =
  | 'below_3_lakh'
  | '3_to_5_lakh'
  | '5_to_10_lakh'
  | '10_to_20_lakh'
  | '20_to_50_lakh'
  | '50_plus_lakh';
export type FamilyType = 'joint' | 'nuclear';
export type FamilyStatus = 'middle_class' | 'upper_middle_class' | 'affluent';

export type ProfileVisibility = 'all_verified' | 'sent_interest_only';
export type PhotoVisibility = 'all_verified' | 'blurred_until_accepted';
export type IncomeVisibility = 'shown' | 'premium_only' | 'hidden';

export type ReportReason =
  | 'fake_profile'
  | 'wrong_community'
  | 'harassment'
  | 'money_request'
  | 'inappropriate_photo'
  | 'other';

export interface PrivacySettings {
  whoCanSeeProfile: ProfileVisibility;
  photoVisibility: PhotoVisibility;
  incomeVisibility: IncomeVisibility;
  hideProfile: boolean;
}

export interface PartnerPreferences {
  ageMin: number;
  ageMax: number;
  ageMustHave: boolean;
  heightMinCm: number;
  heightMaxCm: number;
  heightMustHave: boolean;
  maritalStatuses: MaritalStatus[];
  maritalMustHave: boolean;
  educations: EducationLevel[];
  educationMustHave: boolean;
  occupations: OccupationType[];
  occupationMustHave: boolean;
  locations: string[];
  locationMustHave: boolean;
  diets: DietType[];
  dietMustHave: boolean;
  expectationsNote: string;
}

export interface UserProfile {
  id: string;
  mobile?: string;
  email?: string;
  accountStatus: AccountStatus;
  profileState: ProfileState;
  verificationStatus: VerificationStatus;
  verificationReason?: string;
  ageVerified: boolean;
  kundaliVerified?: boolean;

  // Step 1: Basics (community, dob, gender locked after approval)
  fullName: string;
  dob: string; // YYYY-MM-DD
  age: number;
  gender: Gender;
  lookingFor: LookingFor;
  community: Community;
  maritalStatus: MaritalStatus;
  childrenStatus?: ChildrenStatus;
  heightCm: number;

  // Step 2: Birth details
  birthTime: string;
  birthTimeAccuracy: 'exact' | 'approximate';
  birthPlace: string;
  manglik: ManglikStatus;
  kundaliFileName?: string;
  kundaliFileUri?: string;

  // Step 3: Education & career
  highestEducation: EducationLevel;
  educationDetail: string;
  institution?: string;
  occupation: OccupationType;
  employerOrBusiness?: string;
  annualIncome?: IncomeRange;

  // Step 4: Family
  fatherOccupation?: string;
  motherOccupation?: string;
  brothersCount: number;
  brothersMarried: number;
  sistersCount: number;
  sistersMarried: number;
  familyType: FamilyType;
  familyStatus: FamilyStatus;
  nativePlace: string;
  currentCity: string;
  currentState: string;

  // Step 5: Lifestyle
  diet: DietType;
  smoking: HabitFrequency;
  drinking: HabitFrequency;
  languagesKnown: string[];

  // Step 6: About me
  aboutMe: string;

  // Step 7: Photos (1-6)
  photos: string[];

  // Step 8: Partner Preferences
  preferences: PartnerPreferences;

  // Step 9: Verification documents (masked Aadhaar + Bio Data)
  aadhaarFileName?: string;
  biodataFileName?: string;
  consentAccepted?: boolean;

  // Privacy
  privacy: PrivacySettings;
  lastActiveMinutesAgo?: number;
  createdAt: string;
}

export type InterestStatus = 'pending' | 'accepted' | 'declined' | 'ignored';

export interface InterestItem {
  id: string;
  fromUserId: string;
  toUserId: string;
  note?: string;
  declineReason?: string;
  status: InterestStatus;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: string;
  status: 'sent' | 'delivered' | 'read';
}

export interface ChatThread {
  id: string;
  participantId: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface ShortlistEntry {
  profileId: string;
  note: string;
  createdAt: string;
}

export type SortOption = 'best_match' | 'newest' | 'recently_active' | 'nearest';

export interface SearchFilters {
  ageMin: number;
  ageMax: number;
  heightMinCm: number;
  heightMaxCm: number;
  maritalStatus?: MaritalStatus;
  education?: EducationLevel;
  occupation?: OccupationType;
  cityOrState?: string;
  diet?: DietType;
  withPhotoOnly: boolean;
}
