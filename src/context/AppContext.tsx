import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Language, translations } from '../i18n/translations';
import {
  ChatMessage,
  ChatThread,
  Community,
  Gender,
  InterestItem,
  LookingFor,
  PrivacySettings,
  ReportReason,
  ShortlistEntry,
  UserProfile,
} from '../types/models';
import { MOCK_PROFILES } from '../data/mockProfiles';
import { maskRestrictedContactInfo } from '../utils/validation';
import { apiRequest, setApiToken } from '../services/api';

interface AppContextValue {
  lang: Language;
  setLang: (l: Language) => void;
  t: (typeof translations)[Language];

  isAuthenticated: boolean;
  hasCompletedOnboarding: boolean;
  currentUser: UserProfile;
  allProfiles: UserProfile[];

  signInWithOtp: (
    identifier: string,
    mode: 'mobile' | 'email',
    intent: 'login' | 'register',
    otp: string
  ) => Promise<void>;
  completeOnboarding: (data: {
    fullName: string;
    dob: string;
    age: number;
    gender: Gender;
    lookingFor: LookingFor;
    community: Community;
    birthTime: string;
    birthTimeAccuracy: 'exact' | 'approximate';
    birthPlace: string;
    manglik: UserProfile['manglik'];
    kundaliFileName?: string;
    kundaliFileUri?: string;
  }) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updatePrivacy: (patch: Partial<PrivacySettings>) => void;
  submitVerification: (aadhaarFile: string, biodataFile: string) => void;
  approveDemoVerification: () => void;

  interests: InterestItem[];
  sendInterest: (toUserId: string, note?: string) => { ok: boolean; error?: string };
  respondInterest: (interestId: string, action: 'accepted' | 'declined' | 'ignored', reason?: string) => void;

  shortlists: ShortlistEntry[];
  toggleShortlist: (profileId: string, note?: string) => void;

  blockedIds: string[];
  blockUser: (profileId: string) => void;
  unblockUser: (profileId: string) => void;
  reportUser: (profileId: string, reason: ReportReason, details?: string) => void;

  chats: ChatThread[];
  messagesByChat: Record<string, ChatMessage[]>;
  sendMessage: (chatId: string, text: string) => void;

  logout: () => void;
  deleteAccount: () => void;
}

const DEFAULT_USER: UserProfile = {
  id: 'me_001',
  accountStatus: 'onboarding',
  profileState: 'draft',
  verificationStatus: 'not_submitted',
  ageVerified: false,
  fullName: '',
  dob: '',
  age: 25,
  gender: 'male',
  lookingFor: 'bride',
  community: 'Bhumihar',
  maritalStatus: 'never_married',
  heightCm: 173,
  birthTime: '',
  birthTimeAccuracy: 'exact',
  birthPlace: '',
  manglik: 'dont_know',
  highestEducation: 'graduate',
  educationDetail: '',
  occupation: 'private_job',
  brothersCount: 0,
  brothersMarried: 0,
  sistersCount: 0,
  sistersMarried: 0,
  familyType: 'nuclear',
  familyStatus: 'middle_class',
  nativePlace: '',
  currentCity: 'Patna',
  currentState: 'Bihar',
  diet: 'vegetarian',
  smoking: 'never',
  drinking: 'never',
  languagesKnown: ['Hindi', 'English'],
  aboutMe: '',
  photos: [],
  preferences: {
    ageMin: 21,
    ageMax: 28,
    ageMustHave: false,
    heightMinCm: 152,
    heightMaxCm: 175,
    heightMustHave: false,
    maritalStatuses: ['never_married'],
    maritalMustHave: false,
    educations: ['graduate', 'postgraduate', 'professional'],
    educationMustHave: false,
    occupations: ['private_job', 'government_job', 'doctor', 'engineer'],
    occupationMustHave: false,
    locations: ['Bihar', 'Jharkhand', 'Uttar Pradesh'],
    locationMustHave: false,
    diets: ['vegetarian'],
    dietMustHave: false,
    expectationsNote: '',
  },
  privacy: {
    whoCanSeeProfile: 'all_verified',
    photoVisibility: 'all_verified',
    incomeVisibility: 'shown',
    hideProfile: false,
  },
  createdAt: new Date().toISOString(),
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Language>('en');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile>(DEFAULT_USER);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>(MOCK_PROFILES);

  const [interests, setInterests] = useState<InterestItem[]>([
    {
      id: 'int_1',
      fromUserId: 'f_bhumihar_2',
      toUserId: 'me_001',
      note: 'Namaste, our families share similar values and background.',
      status: 'pending',
      createdAt: '2026-12-22T12:00:00.000Z',
    },
  ]);

  const [shortlists, setShortlists] = useState<ShortlistEntry[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [messagesByChat, setMessagesByChat] = useState<Record<string, ChatMessage[]>>({});

  useEffect(() => {
    AsyncStorage.getItem('sangam_session_token')
      .then(async (token) => {
        if (!token) return;
        setApiToken(token);
        const profile = await apiRequest<UserProfile>('/api/me');
        setCurrentUser(profile);
        setHasCompletedOnboarding(Boolean(profile.fullName && profile.dob));
        setIsAuthenticated(true);
      })
      .catch(() => {
        setApiToken(null);
        AsyncStorage.removeItem('sangam_session_token');
      });
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    apiRequest<UserProfile[]>('/api/profiles')
      .then(setAllProfiles)
      .catch(() => setAllProfiles(MOCK_PROFILES));
  }, [isAuthenticated]);

  const signInWithOtp = async (
    identifier: string,
    mode: 'mobile' | 'email',
    intent: 'login' | 'register',
    otp: string
  ) => {
    const result = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ identifier, mode, intent, otp }),
    });
    setApiToken(result.token);
    await AsyncStorage.setItem('sangam_session_token', result.token);
    setCurrentUser(result.user);
    setHasCompletedOnboarding(Boolean(result.user.fullName && result.user.dob));
    setIsAuthenticated(true);
  };

  const completeOnboarding: AppContextValue['completeOnboarding'] = async (data) => {
    const profile = await apiRequest<UserProfile>('/api/me/onboarding', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setCurrentUser(profile);
    setHasCompletedOnboarding(true);
  };

  const updateProfile = async (patch: Partial<UserProfile>) => {
    setCurrentUser((prev) => ({ ...prev, ...patch }));
    const profile = await apiRequest<UserProfile>('/api/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setCurrentUser(profile);
  };

  const updatePrivacy = (patch: Partial<PrivacySettings>) => {
    const nextPrivacy = { ...currentUser.privacy, ...patch };
    setCurrentUser((prev) => ({
      ...prev,
      privacy: nextPrivacy,
    }));
    apiRequest<UserProfile>('/api/me', {
      method: 'PATCH',
      body: JSON.stringify({ privacy: nextPrivacy }),
    }).catch(() => {});
  };

  const submitVerification = (aadhaarFile: string, biodataFile: string) => {
    apiRequest<UserProfile>('/api/me/verification', {
      method: 'POST',
      body: JSON.stringify({ aadhaarFileName: aadhaarFile, biodataFileName: biodataFile }),
    }).then(setCurrentUser).catch(() => {});
  };

  const approveDemoVerification = () => {
    setCurrentUser((prev) => ({
      ...prev,
      verificationStatus: 'approved',
      ageVerified: true,
      profileState: 'live',
      accountStatus: 'active',
    }));
  };

  const sendInterest = (toUserId: string, note?: string) => {
    const todayCount = interests.filter((i) => i.fromUserId === currentUser.id).length;
    if (todayCount >= 5) {
      return { ok: false, error: 'Daily limit of 5 interests reached for Free plan.' };
    }
    const existingReverse = interests.find(
      (i) => i.fromUserId === toUserId && i.toUserId === currentUser.id && i.status === 'pending'
    );
    if (existingReverse) {
      respondInterest(existingReverse.id, 'accepted');
      return { ok: true };
    }
    const item: InterestItem = {
      id: `int_${interests.length + 1}`,
      fromUserId: currentUser.id,
      toUserId,
      note: note?.slice(0, 150),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    setInterests((prev) => [item, ...prev]);
    return { ok: true };
  };

  const respondInterest = (
    interestId: string,
    action: 'accepted' | 'declined' | 'ignored',
    reason?: string
  ) => {
    setInterests((prev) =>
      prev.map((item) => {
        if (item.id !== interestId) return item;
        if (action === 'accepted') {
          const otherId = item.fromUserId === currentUser.id ? item.toUserId : item.fromUserId;
          setChats((curr) => {
            if (curr.some((c) => c.participantId === otherId)) return curr;
            const chatId = `chat_${otherId}`;
            setMessagesByChat((m) => ({
              ...m,
              [chatId]: [
                {
                  id: `msg_${Date.now()}`,
                  chatId,
                  senderId: otherId,
                  text: 'Namaste! Thank you for accepting the interest.',
                  createdAt: new Date().toISOString(),
                  status: 'read',
                },
              ],
            }));
            return [
              {
                id: chatId,
                participantId: otherId,
                lastMessage: 'Namaste! Thank you for accepting the interest.',
                lastMessageAt: new Date().toISOString(),
                unreadCount: 1,
              },
              ...curr,
            ];
          });
        }
        return { ...item, status: action, declineReason: reason };
      })
    );
  };

  const toggleShortlist = (profileId: string, note = '') => {
    setShortlists((prev) => {
      const exists = prev.some((s) => s.profileId === profileId);
      if (exists) return prev.filter((s) => s.profileId !== profileId);
      return [{ profileId, note: note.slice(0, 200), createdAt: new Date().toISOString() }, ...prev];
    });
  };

  const blockUser = (profileId: string) => {
    setBlockedIds((prev) => (prev.includes(profileId) ? prev : [...prev, profileId]));
    setChats((prev) => prev.filter((c) => c.participantId !== profileId));
  };

  const unblockUser = (profileId: string) => {
    setBlockedIds((prev) => prev.filter((id) => id !== profileId));
  };

  const reportUser = (_profileId: string, _reason: ReportReason, _details?: string) => {};

  const sendMessage = (chatId: string, rawText: string) => {
    const trimmed = rawText.trim().slice(0, 1000);
    if (!trimmed) return;
    const maskedText = maskRestrictedContactInfo(trimmed);
    const msg: ChatMessage = {
      id: `msg_${Date.now()}`,
      chatId,
      senderId: currentUser.id,
      text: maskedText,
      createdAt: new Date().toISOString(),
      status: 'delivered',
    };
    setMessagesByChat((prev) => ({
      ...prev,
      [chatId]: [...(prev[chatId] ?? []), msg],
    }));
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId ? { ...c, lastMessage: maskedText, lastMessageAt: msg.createdAt, unreadCount: 0 } : c
      )
    );
  };

  const logout = () => {
    apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setApiToken(null);
    AsyncStorage.removeItem('sangam_session_token');
    setIsAuthenticated(false);
  };

  const deleteAccount = () => {
    apiRequest('/api/me', { method: 'DELETE' }).catch(() => {});
    setApiToken(null);
    AsyncStorage.removeItem('sangam_session_token');
    setCurrentUser(DEFAULT_USER);
    setHasCompletedOnboarding(false);
    setIsAuthenticated(false);
    setChats([]);
    setShortlists([]);
    setBlockedIds([]);
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t: translations[lang],
        isAuthenticated,
        hasCompletedOnboarding,
        currentUser,
        allProfiles,
        signInWithOtp,
        completeOnboarding,
        updateProfile,
        updatePrivacy,
        submitVerification,
        approveDemoVerification,
        interests,
        sendInterest,
        respondInterest,
        shortlists,
        toggleShortlist,
        blockedIds,
        blockUser,
        unblockUser,
        reportUser,
        chats,
        messagesByChat,
        sendMessage,
        logout,
        deleteAccount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
