import React from 'react';
import {Pressable, Text} from 'react-native';
import {useRouter} from 'expo-router';
import {useAuth} from '@context/AuthContext';

export default function LogoutButton() {
  const {logout} = useAuth();
  const router = useRouter();

  const onLogout = async () => {
    await logout();
    router.replace('/auth');
  };

  return (
    <Pressable 
      onPress={onLogout} 
      className="px-4 py-[10px] rounded-xl bg-neutral-800"
    >
      <Text className="text-neutral-0 font-bold text-sm">Logout</Text>
    </Pressable>
  );
}