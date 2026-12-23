import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClientProvider } from '@tanstack/react-query';
import { loadSession } from '../src/data/tokenStorage';
import { loadOnboardingSeen, markOnboardingSeen } from '../src/data/onboardingState';
import { queryClient } from '../src/data/query';
import { useAuth } from '../src/store/auth';
import { colors } from '../src/theme/tokens';
import '../src/theme/global.css';
import { useConnectivity } from '../src/features/useConnectivity';
import { useDriverLocation } from '../src/features/useDriverLocation';
import { PersistentNavBar } from '../src/components/PersistentNavBar';
import { SplashCurtain } from '../src/components/SplashCurtain';

function AppServices() {
  useConnectivity();
  useDriverLocation();
  return null;
}

export default function RootLayout() {
  const ready = useAuth((state) => state.ready);
  const [splashVisible, setSplashVisible] = useState(true);

  useEffect(() => {
    Promise.all([loadSession(), loadOnboardingSeen()])
      .then(([session, seen]) => {
        if (session && !seen) void markOnboardingSeen();
        useAuth.setState({ session, onboardingSeen: seen || !!session, ready: true });
      })
      .catch(() => useAuth.setState({ session: null, ready: true }));
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AppServices />
          <StatusBar style={splashVisible ? 'light' : 'dark'} />
          <View style={{ flex: 1, backgroundColor: '#DFE9E5', alignItems: 'center' }}>
            <View
              style={{ flex: 1, width: '100%', maxWidth: 560, backgroundColor: colors.background }}
            >
              {ready ? (
                <>
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      animation: 'fade',
                      contentStyle: { backgroundColor: colors.background },
                    }}
                  />
                  <PersistentNavBar />
                </>
              ) : (
                <ActivityIndicator
                  accessibilityLabel="Opening Biyahe"
                  color={colors.primary}
                  style={{ flex: 1 }}
                />
              )}
              {splashVisible && <SplashCurtain onDismiss={() => setSplashVisible(false)} />}
            </View>
          </View>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
