import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { MatchBubbleProvider } from './src/components/game/MatchBubbles';
import { InitialSplash } from './src/components/ui/InitialSplash';
import { CoinShopModal } from './src/components/shop/CoinShopModal';
import { EntryProvider, useEntry } from './src/context/EntryContext';
import { DailyStreakProvider } from './src/context/DailyStreakContext';
import { useWallet, WalletProvider } from './src/context/WalletContext';
import { DailyStreakModal } from './src/components/daily/DailyStreakModal';
import { MusicProvider } from './src/context/MusicContext';
import { PrivacyProvider } from './src/context/PrivacyContext';
import i18n, { initI18n } from './src/i18n';
import { createLinking } from './src/navigation/linking';
import { AppStackParamList, AuthStackParamList } from './src/navigation/types';
import FortuneSetupScreen from './src/screens/FortuneSetupScreen';
import GalleryScreen from './src/screens/GalleryScreen';
import MusicSettingsScreen from './src/screens/MusicSettingsScreen';
import PrivacyPolicyScreen from './src/screens/PrivacyPolicyScreen';
import GameScreen from './src/screens/GameScreen';
import HomeScreen from './src/screens/HomeScreen';
import HowToPlayScreen from './src/screens/HowToPlayScreen';
import NotFoundScreen from './src/screens/NotFoundScreen';
import PersonEditorScreen from './src/screens/PersonEditorScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ResultScreen from './src/screens/ResultScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import { PlayUpdateCoordinator } from './src/components/updates/PlayUpdateCoordinator';
import { ErrorBoundary } from './src/components/ui/ErrorBoundary';
import { HeaderBack } from './src/components/ui/HeaderBack';
import { LandscapeSafeArea } from './src/components/ui/LandscapeSafeArea';
import { clearFortuneReminders } from './src/notifications/fortuneReminders';
import { colors, useAppFonts } from './src/theme';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();

const screenOptions = {
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: colors.primaryDark,
  headerTitleStyle: { fontWeight: '700' as const, color: colors.text },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
  animation: 'slide_from_right' as const,
};

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ ...screenOptions, headerShown: false }}>
      <AuthStack.Screen name="Welcome" component={WelcomeScreen} />
      <AuthStack.Screen name="NotFound" component={NotFoundScreen} />
    </AuthStack.Navigator>
  );
}

function MainNavigator() {
  const { t } = useTranslation();
  return (
    <AppStack.Navigator
      screenOptions={({ navigation }) => ({
        ...screenOptions,
        headerBackTitleVisible: false,
        headerLeft: ({ canGoBack }) =>
          canGoBack ? (
            <HeaderBack
              accessibilityLabel={t('common.back')}
              onPress={() => navigation.goBack()}
            />
          ) : null,
      })}
    >
      <AppStack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
      <AppStack.Screen name="Profile" component={ProfileScreen} options={{ title: t('profile.title') }} />
      <AppStack.Screen
        name="PersonEditor"
        component={PersonEditorScreen}
        options={{ title: t('personEditor.new') }}
      />
      <AppStack.Screen
        name="FortuneSetup"
        component={FortuneSetupScreen}
        options={{ title: t('fortuneSetup.title') }}
      />
      <AppStack.Screen name="Game" component={GameScreen} options={{ headerShown: false }} />
      <AppStack.Screen name="Result" component={ResultScreen} options={{ title: t('result.title') }} />
      {__DEV__ ? (
        <AppStack.Screen
          name="Gallery"
          component={GalleryScreen}
          options={{ title: t('profile.openGallery') }}
        />
      ) : null}
      <AppStack.Screen
        name="MusicSettings"
        component={MusicSettingsScreen}
        options={{ title: t('music.title') }}
      />
      <AppStack.Screen
        name="PrivacyPolicy"
        component={PrivacyPolicyScreen}
        options={{ title: t('legal.privacyTitle') }}
      />
      <AppStack.Screen
        name="HowToPlay"
        component={HowToPlayScreen}
        options={{ title: t('tutorial.title') }}
      />
      <AppStack.Screen
        name="NotFound"
        component={NotFoundScreen}
        options={{ title: t('notFound.title'), headerShown: false }}
      />
    </AppStack.Navigator>
  );
}

function SplashGate({
  i18nReady,
  children,
}: {
  i18nReady: boolean;
  children: React.ReactNode;
}) {
  const { ready } = useEntry();
  const wallet = useWallet();
  const fontsReady = useAppFonts();
  const [gone, setGone] = useState(false);

  if (!gone) {
    return (
      <InitialSplash
        ready={i18nReady && ready && wallet.ready && fontsReady}
        onFinished={() => setGone(true)}
      />
    );
  }

  return <>{children}</>;
}

function ShopHost() {
  const wallet = useWallet();
  return <CoinShopModal visible={wallet.shopOpen} onClose={wallet.closeShop} />;
}

function DailyStreakHost() {
  return <DailyStreakModal />;
}

function Root() {
  const { entered } = useEntry();
  const linking = useMemo(() => createLinking(entered), [entered]);

  return (
    <NavigationContainer
      key={entered ? 'app' : 'welcome'}
      linking={linking}
      documentTitle={{
        formatter: (options) =>
          typeof options?.title === 'string' && options.title.trim()
            ? options.title
            : 'Love Match 100',
      }}
    >
      <StatusBar style="dark" />
      {entered ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

export default function App() {
  const [i18nReady, setI18nReady] = useState(false);

  useEffect(() => {
    initI18n().finally(() => setI18nReady(true));
  }, []);

  useEffect(() => {
    // Older builds could schedule local fortune reminders — clear them after first paint.
    const id = setTimeout(() => {
      void clearFortuneReminders();
    }, 1500);
    return () => clearTimeout(id);
  }, []);

  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <LandscapeSafeArea>
          <ErrorBoundary name="root">
            <I18nextProvider i18n={i18n}>
              <EntryProvider>
              <WalletProvider>
                <DailyStreakProvider>
                  <SplashGate i18nReady={i18nReady}>
                    <MatchBubbleProvider>
                      <PrivacyProvider>
                        <MusicProvider>
                          <ErrorBoundary name="app">
                            <Root />
                            <ShopHost />
                            <DailyStreakHost />
                            <PlayUpdateCoordinator />
                          </ErrorBoundary>
                        </MusicProvider>
                      </PrivacyProvider>
                    </MatchBubbleProvider>
                  </SplashGate>
                </DailyStreakProvider>
              </WalletProvider>
              </EntryProvider>
            </I18nextProvider>
          </ErrorBoundary>
        </LandscapeSafeArea>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});
