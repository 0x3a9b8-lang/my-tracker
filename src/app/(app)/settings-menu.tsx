import React from 'react';
import {View, Text, Pressable, Platform} from 'react-native';
import {useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

export default function SettingsMenuScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleLogout = () => {
    router.back();
    router.push('/(app)/logout-confirm');
  };

  const bottomPadding = Platform.OS === 'ios' ? Math.max(insets.bottom, 20) : insets.bottom + 8;

  return (
    <Pressable 
      className="flex-1 bg-black/70 justify-end"
      onPress={() => router.back()}
    >
      <View 
        className="bg-neutral-0"
        style={{
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          paddingTop: 12,
          paddingBottom: bottomPadding,
          shadowColor: '#000',
          shadowOffset: {width: 0, height: -2},
          shadowOpacity: 0.25,
          shadowRadius: 8,
          elevation: 10,
        }}
        pointerEvents="box-none"
      >
        <View className="self-center mb-4" pointerEvents="none">
          <View className="w-12 h-1 bg-neutral-300 rounded-full" />
        </View>

        <View className="px-4 mb-2" pointerEvents="none">
          <Text className="text-text-secondary text-xl font-semibold">Settings</Text>
        </View>

        <Pressable
          onPress={handleLogout}
          className="flex-row items-center px-4 py-4 bg-error-light rounded-2xl active:bg-error-light/80 bg-red-400 m-4 shadow-md"
          android_ripple={{color: '#FEE2E2'}}
          pointerEvents="auto"
        >
          <View className="flex-1">
            <Text className="text-error font-semibold text-white text-base">Logout</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={'#FFFFFF'}/>
        </Pressable>
      </View>
    </Pressable>
  );
}

