import React from 'react';
import {Redirect, Stack, useRouter} from 'expo-router';
import {useAuth} from '@context/AuthContext';
import {Ionicons} from '@expo/vector-icons';
import {Pressable} from 'react-native';
import {HeaderMenuButton} from '@components/HeaderMenuButton';

export default function AppLayout() {
  const router = useRouter();
  const {user, loading} = useAuth();
  const isAdmin = user?.role === 'admin';

  if (loading) return null;

  if (!user) return <Redirect href="/auth"/>;

  const headerLeftButton =
    <Pressable onPress={() => router.back()} hitSlop={10}>
      <Ionicons name="chevron-back" size={24} color={'#1E63DA'}/>
    </Pressable>

  return (
    <Stack
      screenOptions={{
        headerStyle: {backgroundColor: '#fff'},
        headerTintColor: '#1A1F36',
        headerShadowVisible: true,
        headerTitleAlign: 'center',
        headerLeft: () => headerLeftButton,
      }}>
      <Stack.Screen 
        name="index" 
        options={{
          title: 'Students', 
          headerLeft: () => null,
          headerRight: () => <HeaderMenuButton />
        }}
      />
      <Stack.Screen 
        name="routes"
        options={{
          title: isAdmin ? 'Student routes' : 'My routes',
          headerLeft: () => (isAdmin ? headerLeftButton : null),
          headerRight: () => <HeaderMenuButton />,
          animation: 'none',
        }}
      />
      <Stack.Screen 
        name="route-details" 
        options={{
          title: 'Route Details',
          headerRight: () => <HeaderMenuButton />
        }}
      />
      <Stack.Screen 
        name="record-route" 
        options={{
          title: 'Record Route',
          headerRight: () => <HeaderMenuButton />
        }}
      />
      <Stack.Screen name="change-password" options={{
        title: 'Change password',
        presentation: 'transparentModal',
        animation: 'fade',
        headerShown: false,
        contentStyle: {backgroundColor: 'transparent'}
      }}/>
      <Stack.Screen name="register-user" options={{
        title: 'Register User',
        presentation: 'transparentModal',
        animation: 'fade',
        headerShown: false,
        contentStyle: {backgroundColor: 'transparent'}
      }}/>
      <Stack.Screen name="settings-menu" options={{
        title: 'Settings',
        presentation: 'transparentModal',
        animation: 'fade',
        headerShown: false,
        contentStyle: {backgroundColor: 'transparent'}
      }}/>
      <Stack.Screen name="logout-confirm" options={{
        title: 'Logout',
        presentation: 'transparentModal',
        animation: 'fade',
        headerShown: false,
        contentStyle: {backgroundColor: 'transparent'}
      }}/>
      <Stack.Screen name="info-modal" options={{
        title: 'Information',
        presentation: 'transparentModal',
        animation: 'fade',
        headerShown: false,
        contentStyle: {backgroundColor: 'transparent'}
      }}/>
    </Stack>
  );
}
