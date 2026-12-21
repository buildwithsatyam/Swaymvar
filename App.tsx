import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Heart, Home, MessageCircle, Search, User } from 'lucide-react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/context/AppContext';
import { Colors } from './src/theme/tokens';
import { SplashScreen } from './src/screens/SplashScreen';
import { SignInScreen } from './src/screens/SignInScreen';
import { OtpScreen } from './src/screens/OtpScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ProfileBuilderScreen } from './src/screens/ProfileBuilderScreen';
import { AgeVerificationScreen } from './src/screens/AgeVerificationScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { ProfileDetailScreen } from './src/screens/ProfileDetailScreen';
import { InterestsScreen } from './src/screens/InterestsScreen';
import { MessagesScreen } from './src/screens/MessagesScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

const Tab = createBottomTabNavigator();

function RootNavigator() {
  const { isAuthenticated, hasCompletedOnboarding, t } = useApp();
  const [splashDone, setSplashDone] = useState(false);
  const [otpTarget, setOtpTarget] = useState<{
    identifier: string;
    mode: 'mobile' | 'email';
    intent: 'login' | 'register';
  } | null>(null);
  const [activeOverlay, setActiveOverlay] = useState<
    | { type: 'profile_detail'; profileId: string }
    | { type: 'profile_builder' }
    | { type: 'age_verification' }
    | null
  >(null);
  const [pendingChatId, setPendingChatId] = useState<string | null>(null);

  if (!splashDone) {
    return <SplashScreen onFinish={() => setSplashDone(true)} />;
  }

  if (!isAuthenticated) {
    if (otpTarget) {
      return (
        <OtpScreen
          identifier={otpTarget.identifier}
          mode={otpTarget.mode}
          intent={otpTarget.intent}
          onBack={() => setOtpTarget(null)}
        />
      );
    }
    return (
      <SignInScreen
        onOtpRequested={(identifier, mode, intent) => setOtpTarget({ identifier, mode, intent })}
      />
    );
  }

  if (!hasCompletedOnboarding) {
    return <OnboardingScreen />;
  }

  if (activeOverlay?.type === 'profile_detail') {
    return (
      <ProfileDetailScreen
        profileId={activeOverlay.profileId}
        onBack={() => setActiveOverlay(null)}
      />
    );
  }

  if (activeOverlay?.type === 'profile_builder') {
    return (
      <ProfileBuilderScreen
        onBack={() => setActiveOverlay(null)}
        onGoToVerification={() => setActiveOverlay({ type: 'age_verification' })}
      />
    );
  }

  if (activeOverlay?.type === 'age_verification') {
    return <AgeVerificationScreen onBack={() => setActiveOverlay(null)} />;
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: Colors.crimsonPrimary,
          tabBarInactiveTintColor: Colors.textMuted,
          tabBarStyle: {
            backgroundColor: Colors.surface,
            borderTopColor: Colors.border,
            height: 62,
            paddingBottom: 8,
            paddingTop: 6,
          },
        }}
      >
        <Tab.Screen
          name="Home"
          options={{
            tabBarLabel: t.nav.home,
            tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
          }}
        >
          {({ navigation }) => (
            <DashboardScreen
              onOpenProfile={(profileId) =>
                setActiveOverlay({ type: 'profile_detail', profileId })
              }
              onOpenVerification={() => setActiveOverlay({ type: 'age_verification' })}
              onOpenProfileBuilder={() => setActiveOverlay({ type: 'profile_builder' })}
              onOpenSearch={() => navigation.navigate('Search')}
              onOpenInterests={() => navigation.navigate('Interests')}
              onOpenMessages={() => navigation.navigate('Messages')}
            />
          )}
        </Tab.Screen>

        <Tab.Screen
          name="Search"
          options={{
            tabBarLabel: t.nav.search,
            tabBarIcon: ({ color, size }) => <Search size={size} color={color} />,
          }}
        >
          {() => (
            <SearchScreen
              onOpenProfile={(profileId) =>
                setActiveOverlay({ type: 'profile_detail', profileId })
              }
            />
          )}
        </Tab.Screen>

        <Tab.Screen
          name="Interests"
          options={{
            tabBarLabel: t.nav.interests,
            tabBarIcon: ({ color, size }) => <Heart size={size} color={color} />,
          }}
        >
          {({ navigation }) => (
            <InterestsScreen
              onOpenProfile={(profileId) =>
                setActiveOverlay({ type: 'profile_detail', profileId })
              }
              onOpenChat={(chatId) => {
                setPendingChatId(chatId);
                navigation.navigate('Messages');
              }}
            />
          )}
        </Tab.Screen>

        <Tab.Screen
          name="Messages"
          options={{
            tabBarLabel: t.nav.messages,
            tabBarIcon: ({ color, size }) => <MessageCircle size={size} color={color} />,
          }}
        >
          {() => (
            <MessagesScreen
              initialChatId={pendingChatId}
              onClearInitialChat={() => setPendingChatId(null)}
            />
          )}
        </Tab.Screen>

        <Tab.Screen
          name="Profile"
          options={{
            tabBarLabel: t.nav.profile,
            tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
          }}
        >
          {() => (
            <SettingsScreen
              onEditProfile={() => setActiveOverlay({ type: 'profile_builder' })}
              onOpenVerification={() => setActiveOverlay({ type: 'age_verification' })}
            />
          )}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}
