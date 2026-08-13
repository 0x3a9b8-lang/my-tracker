import 'react-native-gesture-handler';
import '../../global.css';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import {useFonts} from 'expo-font';
import {Stack} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import {AuthProvider} from '@context/AuthContext';
import {useEffect} from "react";
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';

export {ErrorBoundary,} from 'expo-router';

export const unstable_settings = {initialRouteName: '(app)',};

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60, // 1 minute
      gcTime: 1000 * 60 * 5, // 5 minutes (formerly cacheTime)
    },
  },
});

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {/*<NetworkBanner />*/}
        <RootLayoutNav/>
      </AuthProvider>
    </QueryClientProvider>
  )
}

function RootLayoutNav() {

  return (
      <Stack>
        <Stack.Screen name="(app)" options={{headerShown: false}}/>
        <Stack.Screen name="auth" options={{headerShown: false, animation: 'fade'}}/>
      </Stack>
  );
}
