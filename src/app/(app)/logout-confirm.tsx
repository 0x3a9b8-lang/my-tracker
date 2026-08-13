import React, {useState} from 'react';
import {View, Text, Pressable, ActivityIndicator, Alert} from 'react-native';
import {useRouter} from 'expo-router';
import {useAuth} from '@context/AuthContext';
import {api} from '@api/api';

export default function LogoutConfirmScreen() {
  const router = useRouter();
  const {logout, user} = useAuth();
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      // Check for active route before logout
      if (user?.id && user.role === 'student') {
        try {
          const routes = await api.listRoutes(user.id);
          const activeRoute = routes?.items?.find((r: any) => !r.stopped_at);
          
          if (activeRoute) {
            // Stop active route before logout
            console.log('[Logout] Stopping active route before logout:', activeRoute.id);
            try {
              await api.stopRoute(activeRoute.id, Number(activeRoute.distance_m || 0));
              console.log('[Logout] Active route stopped successfully');
            } catch (error: any) {
              console.error('[Logout] Failed to stop route:', error?.message || error);
              // Continue with logout even if stop fails
            }
          }
        } catch (error) {
          // Ignore errors when checking routes - continue with logout
          console.warn('[Logout] Failed to check for active routes:', error);
        }
      }
      
      await logout();
      router.replace('/auth');
    } catch (error) {
      console.error('Logout error:', error);
      Alert.alert('Logout Error', 'Failed to logout. Please try again.');
      setBusy(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <Pressable 
      className="flex-1 bg-black/70 justify-center items-center"
      onPress={handleCancel}
    >
      <View 
        className="w-[90%] bg-neutral-0 rounded-3xl p-7 shadow-xl"
        style={{
          maxWidth: 400,
        }}
        pointerEvents="box-none"
      >
        <View className="items-center mb-7" pointerEvents="none">
          <View className="w-16 h-16 rounded-full bg-error-light justify-center items-center mb-4">
            <Text className="text-[32px]">⚠️</Text>
          </View>
          <Text className="text-text-primary text-2xl font-extrabold mb-1.5 text-center">Logout</Text>
          <Text className="text-text-secondary text-sm text-center">
            Are you sure you want to logout?
          </Text>
        </View>
        
        <View className="flex-row gap-3 mt-5" pointerEvents="auto">
          <Pressable 
            className="flex-1 items-center p-4 rounded-xl bg-neutral-400 shadow-md"
            disabled={busy} 
            onPress={handleCancel}
          >
            <Text className="text-neutral-0 font-bold text-base">Cancel</Text>
          </Pressable>
          <Pressable 
            className="flex-1 items-center p-4 rounded-xl bg-red-400 shadow-md"
            disabled={busy} 
            onPress={handleConfirm}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF"/>
            ) : (
              <Text className="text-neutral-0 font-bold text-base">Logout</Text>
            )}
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

