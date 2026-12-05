import * as React from 'react';
import { checkForOpenVerseUpdate } from '@/services/openVerseUpdater';
import { observer } from 'mobx-react';
import { NavigationContainer } from '@react-navigation/native';
import { ActivityIndicator, Provider as PaperProvider } from 'react-native-paper';
import { StatusBar, View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  gestureHandlerRootHOC,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import useTheme from '@/hooks/useTheme';
import { rootStyles } from '@/utils/theme';
import WorkspaceDrawer from '@/components/WorkspaceDrawer';
import { PATHS } from './src/utils/paths';
import Screens from '@/screens';
import './global.css';
import { Suspense } from 'react';
import SafeView from '@/components/SafeView';
import useInitialRoute from '@/hooks/useInitialRoute';
import './src/utils/polyfills';
import { BottomSheetProvider } from '@/contexts/BottomSheetContext';
import { LLMPreferenceProvider } from '@/contexts/LLMPreferenceContext';
import { useEnablePushNotifications, useNotificationTapNavigation } from '@/utils/PushNotifications';
import { navigationRef, flushPendingNavigation } from '@/utils/navigationRef';
import { useOnboardingCompleted } from '@/hooks/useOnboardingHook';
import { purgeOrphanedFiles } from '@/utils/fs/cleanup';
import { useScheduledJobsTicker } from '@/utils/ScheduledJobs/scheduler';
import { useSharedContentNavigation } from '@/utils/SharedContent';
import { useDeepLinkNavigation } from '@/utils/DeepLinks';
import HighlightsHost from '@/components/Highlights/HighlightsHost';
import ErrorBoundary, { RootErrorFallback } from '@/components/ErrorBoundary';
import { hydrateLanguage } from '@/i18n';

// ---- OPEN-VERSE Account auth gate (mobile) ----
import {
  isAuthenticated as mobileIsAuthenticated,
  signOut as mobileSignOut,
  switchAccount as mobileSwitchAccount,
  signIn as mobileSignIn,
  onAuthChange as mobileOnAuthChange,
} from '../../../account/mobile.js';

// Auth state for the mobile app gate
let mobileAuthReady = false;
let mobileAuthUser = null;

mobileOnAuthChange((event, data) => {
  if (event === 'authenticated') {
    mobileAuthUser = data.user;
    mobileAuthReady = true;
  } else if (event === 'signed-out' || event === 'account-switched') {
    mobileAuthUser = null;
    mobileAuthReady = true;
  }
});

// Initialize mobile auth with @react-native-google-signin/google-signin
// See account/mobile.js for setup instructions (google-services.json / GoogleService-Info.plist).
mobileSignIn; // reference to keep import alive

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#040714',
    padding: 24,
  },
  brand: {
    alignItems: 'center',
    marginBottom: 32,
  },
  welcome: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
  },
  desc: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 20,
  },
  signInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 320,
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signInButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 600,
    marginLeft: 8,
  },
  foot: {
    marginTop: 16,
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 16,
  },
});

const GoogleLogo = () => (
  <Image
    source={{
      uri: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGcgY2xpcC1wYXRoPSJ1cmwoI2NsaXAwXzE0MzdfMTYzMTYpIj4KPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0yMi41NiAxMi4yNUMyMi41NiAxMS40NyAyMi40OSAxMC43MiAyMi4yOSAxMCAxMiAwIDQuOTMgNC45MyAwIDAgMHY0LjI2aDUuOTJjLS4yNiAxLjM3LTEuMDQgMi41My0yLjIxIDMuMzF2Mi43N2gzLjU3YzIuMDgtMS45MiAzLjI4LTQuNzYgMy4yOC04LjA5ek0xMiAyM2MyLjk3IDAgNS40Ni0uOTggNy4yOC0yLjY2bC0zLjU3LTIuNzdjLS45OC42Ni0yLjIzIDEuMDYtMy43MSAxLjA2LTIuODYgMC01LjI5LTEuOTMtNi4xNi00LjUzSDIuMTh2Mi44NEMzLjk5IDIwLjUzIDcuNyAyMyAxMiAyM3oiLz4KPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik01Ljg0IDE0LjA5Yy0uMjItLjY2LS4zNS0xLjM2LS4zNS0yLjA5czAuMTMtMS40MyAuMzUtMi4wOXY3LjA3SDIuMThDMTEuNDMgMjAuNTMgMzkuOTAgMjMuMDggMTIuOTggMjIuNThsMy42Ni0yLjg0eiIvPgo8cGF0aCBmaWxsPSJ3aGl0ZSIgZD0iTTEyIDUuMzhjMS42MiAwIDMuMDYuNTYgNC4yMSAxLjY0bDMuMTUtMy4xNUMxNy40MiAyLjI3IDE0Ljc2IDAgMTIgMGMzLjcgMCA2LjYyIDIuNDcgNi4xNiA0LjU0bDMuNjYgMi44NGMwLjg3LTIuNiAzLjMtNC41NCA2LjE2LTQuNTZ6Ii8+CjxwYXRoIGZpbGw9IndoaXRlIiBkPSJNMTIgNS4zOGMxLjYyIDAgMy4wNi41NiA0LjIxIDEuNjRMMTEuMzUgMi4yNUMxNy40MiAyLjI3IDE0Ljc2IDAgMTIgMCA3LjcgMCAzLjk5IDIuNDcgMi4xOCA1LjA4bDMuNjYgMi44NGMwLjg3LTIuNiAzLjMtNC41NCA2LjE2LTQuNTZ6Ii8+CjwvZz4KPGRlZnM+CjxjbGlwUGF0aCBpZD0iY2xpcDBfMTQzN18xNjMxNiI+CjxyZWN0IHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgZmlsbD0id2hpdGUiLz4KPC9jbGlwUGF0aD4KPC9kZWZzPgo8L3N2Zz4K',
    }}
    style={{ width: 20, height: 20 }}
  />
);

const GoogleSignInScreen = () => {
  const handleSignIn = async () => {
    try {
      await mobileSignIn();
    } catch (err) {
      console.error('[Mobile] Sign-in failed:', err);
      alert('Sign-in failed. Please try again.');
    }
  };

  return (
    <SafeAreaProvider>
      <SafeView scrollable={false} containerClassNames="flex h-[100vh] justify-center items-center">
        <View style={styles.container}>
          <View style={styles.brand}>
            <View style={{ width: 34, height: 22, marginBottom: 12 }}>
              <GoogleLogo />
            </View>
            <Text style={styles.welcome}>OPEN-VERSE</Text>
            <Text style={styles.desc}>Sign in to OPEN-VERSE</Text>
          </View>
          <TouchableOpacity style={styles.signInButton} onPress={handleSignIn}>
            <GoogleLogo />
            <Text style={styles.signInButtonText}>Sign in with Google</Text>
          </TouchableOpacity>
          <Text style={styles.foot}>
            Your chats are stored privately in your Google Drive appDataFolder.
            No chat data is stored on shared servers or public device folders.
          </Text>
        </View>
      </SafeAreaProvider>
    </SafeAreaProvider>
  );
};

const Drawer = createDrawerNavigator();
const App = observer(() => {
  // ---- AUTH GATE: unauthenticated users see only the login screen ----
  if (!mobileAuthReady || !mobileIsAuthenticated()) {
    return <GoogleSignInScreen />;
  }

  useEnablePushNotifications();
  useNotificationTapNavigation();
  // Files and images other apps share to AnythingLLM open in a new thread with the content attached.
  useSharedContentNavigation();
  // anythingllm:// links, eg. Hugging Face "Use this model" opening the on-device model picker.
  useDeepLinkNavigation();
  // Runs due scheduled jobs while the app is open and keeps the background wake-up armed.
  useScheduledJobsTicker();
  const theme = useTheme();
  const styles = rootStyles(theme);
  const { initialRoute, isLoading } = useInitialRoute();
  const { onboardingCompleted, loadingOnboardingCompleted } = useOnboardingCompleted();
  // Hold the first frame until the saved UI language is applied so it does not flash in the device language.
  const [languageReady, setLanguageReady] = React.useState(false);
  React.useEffect(() => { hydrateLanguage().finally(() => setLanguageReady(true)); }, []);
  // Sweep processed text, generated documents and picker temp files nothing references anymore.
  React.useEffect(() => { purgeOrphanedFiles(); }, []);
  // Once onboarding completes its screens are removed from the drawer, but initialRoute was
  // resolved at launch and may still name one of them. React Navigation 7 throws on an unknown
  // initialRouteName (v6 ignored it), so fall back to Home in that case.
  // Set when the user leaves the root error screen with "Go Home" - the remounted navigator
  // must not reopen the launch route, which may be the screen that crashed.
  const [recoveredFromError, setRecoveredFromError] = React.useState(false);
  const drawerInitialRoute =
    onboardingCompleted &&
    (recoveredFromError || Object.values(PATHS.onboarding).includes(initialRoute.path))
      ? PATHS.home
      : initialRoute.path;

  if (isLoading || loadingOnboardingCompleted || !languageReady)
    React.useEffect(() => {
    checkForOpenVerseUpdate();
  }, []);
  return (
      <SafeAreaProvider>
        <SafeView
          scrollable={false}
          containerClassNames="flex h-[100vh] justify-center items-center">
          <ActivityIndicator
            size="large"
            animating={true}
            color={theme.colors.anythingllm.text.primary}
          />
        </SafeView>
      </SafeAreaProvider>
    );

  // console.log('initialRoute', initialRoute);
  React.useEffect(() => {
    checkForOpenVerseUpdate();
  }, []);
  return (
    <BottomSheetProvider>
      <Suspense fallback={<ActivityIndicator />}>
        <GestureHandlerRootView style={styles.root}>
          <SafeAreaProvider>
            <StatusBar barStyle='default' backgroundColor="transparent" translucent />
            {/*
              No KeyboardProvider (react-native-keyboard-controller) here on purpose.
              Its native view dispatches focus/keyboard events on the UI thread which
              Reanimated turns into a synchronous Fabric commit. When that races a
              commit from the JS thread the two threads deadlock on the Binding
              mutex and Android reports an ANR - reproducible by typing in the
              prompt after a message has been sent. Nothing in the app consumed
              its values; keyboard height comes from RN's Keyboard events instead.
            */}
            {/* Any render error below shows an error screen instead of closing the app */}
            <ErrorBoundary
              name="root"
              fallback={(props) => <RootErrorFallback {...props} />}
              onReset={() => setRecoveredFromError(true)}>
              <PaperProvider theme={theme}>
                <LLMPreferenceProvider>
                  <BottomSheetModalProvider>
                    <NavigationContainer ref={navigationRef} onReady={flushPendingNavigation}>
                      <WorkspaceDrawer initialRouteName={drawerInitialRoute}>
                        {!onboardingCompleted && (
                          <>
                            <Drawer.Screen
                              name={PATHS.onboarding.welcome}
                              component={gestureHandlerRootHOC(
                                Screens.OnboardingWelcome,
                              )}
                              options={{
                                headerShown: false,
                                swipeEnabled: false,
                              }}
                            />
                            <Drawer.Screen
                              name={PATHS.onboarding.model_selection}
                              component={gestureHandlerRootHOC(
                                Screens.OnboardingModelSelection,
                              )}
                              options={{
                                headerShown: false,
                                swipeEnabled: false,
                              }}
                            />
                            <Drawer.Screen
                              name={PATHS.onboarding.survey}
                              component={gestureHandlerRootHOC(
                                Screens.OnboardingSurvey,
                              )}
                              options={{
                                headerShown: false,
                                swipeEnabled: false,
                              }}
                            />
                            <Drawer.Screen
                              name={PATHS.onboarding.data_handling}
                              component={gestureHandlerRootHOC(
                                Screens.OnboardingDataHandling,
                              )}
                              options={{
                                headerShown: false,
                                swipeEnabled: false,
                              }}
                            />
                          </>
                        )}

                        <Drawer.Screen
                          name={PATHS.home}
                          component={gestureHandlerRootHOC(Screens.Home)}
                          options={{ headerShown: false }}
                        />
                        <Drawer.Screen
                          name={PATHS.workspace_chat}
                          component={gestureHandlerRootHOC(
                            Screens.WorkspaceChat,
                          )}
                          options={{ headerShown: false }}
                          initialParams={initialRoute.params}
                        />
                        <Drawer.Screen
                          name={PATHS.workspace_settings}
                          component={gestureHandlerRootHOC(
                            Screens.WorkspaceSettings,
                          )}
                          options={{ headerShown: false }}
                          initialParams={initialRoute.params}
                        />

                        {/* Connect to instance screens and flows */}
                        <Drawer.Screen
                          name={PATHS.connect_to_instance}
                          component={gestureHandlerRootHOC(
                            Screens.ConnectToInstance,
                          )}
                          options={{ headerShown: false }}
                          initialParams={initialRoute.params}
                        />

                        <Drawer.Screen
                          name={PATHS.user_settings}
                          component={gestureHandlerRootHOC(
                            Screens.UserSettings,
                          )}
                          options={{ headerShown: false }}
                        />

                        <Drawer.Screen
                          name={PATHS.scheduled_jobs}
                          component={gestureHandlerRootHOC(
                            Screens.ScheduledJobs,
                          )}
                          options={{ headerShown: false }}
                        />

                        <Drawer.Screen
                          name={PATHS.developer.home}
                          component={gestureHandlerRootHOC(
                            Screens.DevToolsMenu,
                          )}
                          options={{ headerShown: false }}
                        />
                      </WorkspaceDrawer>
                    </NavigationContainer>
                    {/* Shows what's new once after onboarding and once per update that ships highlights */}
                    <HighlightsHost />
                  </BottomSheetModalProvider>
                </LLMPreferenceProvider>
              </PaperProvider>
            </ErrorBoundary>
          </SafeAreaProvider>
        </GestureHandlerRootView>
      </Suspense>
    </BottomSheetProvider>
  );
});

export default App;
