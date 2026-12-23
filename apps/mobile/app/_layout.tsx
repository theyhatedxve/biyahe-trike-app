import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClientProvider } from '@tanstack/react-query';
import { loadSession } from '../src/data/tokenStorage';
import { queryClient } from '../src/data/query';
import { useAuth } from '../src/store/auth';
import { colors } from '../src/theme/tokens';
import '../src/theme/global.css';
import { useConnectivity } from '../src/features/useConnectivity';
import { useDriverLocation } from '../src/features/useDriverLocation';
import { PersistentNavBar } from '../src/components/PersistentNavBar';

function AppServices() {
  useConnectivity();
  useDriverLocation();
  return null;
}

export default function RootLayout() {
  const ready = useAuth((state) => state.ready);
  useEffect(() => {
    loadSession()
      .then((session) => useAuth.getState().setSession(session))
      .catch(() => useAuth.setState({ session: null, ready: true }));
  }, []);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AppServices />
          <StatusBar style="dark" />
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
            </View>
          </View>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
