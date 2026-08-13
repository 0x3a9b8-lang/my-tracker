import React from 'react';
import {useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {Pressable} from 'react-native';

export function HeaderMenuButton() {
  const router = useRouter();

  const handlePress = () => {
    router.push('/(app)/settings-menu');
  };

  return (
    <Pressable onPress={handlePress} hitSlop={10}>
      <Ionicons name="settings-outline" size={24} color={'#1E63DA'}/>
    </Pressable>
  );
}

