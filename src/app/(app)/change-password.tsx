import React, {useState} from 'react';
import {View, Text, TextInput, Pressable, ActivityIndicator, Alert, TouchableOpacity} from 'react-native';
import {useRouter} from 'expo-router';
import {api} from '@api/api';

export default function ChangePasswordScreen() {
  const router = useRouter();
  const [oldP, setOldP] = useState('');
  const [newP1, setNewP1] = useState('');
  const [newP2, setNewP2] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    if (!oldP || !newP1 || !newP2) return Alert.alert('Error', 'Fill all fields');
    if (newP1 !== newP2) return Alert.alert('Error', 'Passwords do not match');
    setBusy(true);
    try {
      await api.changeAdminPassword(oldP, newP1);
      Alert.alert('Success', 'Password updated');
      router.back();
    } catch (e:any) {
      Alert.alert('Error', e?.message || 'Failed to update');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="flex-1 bg-black/70 justify-center items-center">
      <TouchableOpacity 
        className="absolute inset-0" 
        activeOpacity={1} 
        onPress={() => router.back()} 
      />
      <View className="w-[90%] bg-neutral-0 rounded-3xl p-7 shadow-xl">
        <View className="items-center mb-7">
          <View className="w-16 h-16 rounded-full bg-primary-blue-light justify-center items-center mb-4">
            <Text className="text-[32px]">🔒</Text>
          </View>
          <Text className="text-text-primary text-2xl font-extrabold mb-1.5 text-center">Change Password</Text>
          <Text className="text-text-secondary text-sm text-center">Update your admin password</Text>
        </View>
        
        <View className="mb-5">
          <Text className="text-sm font-semibold text-text-primary mb-2">Current Password</Text>
          <TextInput
            placeholder="Enter current password" 
            placeholderTextColor="#9CA3AF"
            className="bg-neutral-50 border-[1.5px] border-border-default text-text-primary p-4 rounded-xl text-base" 
            value={oldP} 
            onChangeText={setOldP}
            secureTextEntry
          />
        </View>
        
        <View className="mb-5">
          <Text className="text-sm font-semibold text-text-primary mb-2">New Password</Text>
          <TextInput
            placeholder="Enter new password" 
            placeholderTextColor="#9CA3AF"
            className="bg-neutral-50 border-[1.5px] border-border-default text-text-primary p-4 rounded-xl text-base" 
            value={newP1} 
            onChangeText={setNewP1}
            secureTextEntry
          />
        </View>
        
        <View className="mb-5">
          <Text className="text-sm font-semibold text-text-primary mb-2">Confirm New Password</Text>
          <TextInput
            placeholder="Repeat new password" 
            placeholderTextColor="#9CA3AF"
            className="bg-neutral-50 border-[1.5px] border-border-default text-text-primary p-4 rounded-xl text-base" 
            value={newP2} 
            onChangeText={setNewP2}
            secureTextEntry
          />
        </View>
        
        <View className="flex-row gap-3 mt-5">
          <Pressable 
            className="flex-1 items-center p-4 rounded-xl bg-neutral-400" 
            disabled={busy} 
            onPress={() => router.back()}
          >
            <Text className="text-neutral-0 font-bold text-base">Cancel</Text>
          </Pressable>
          <Pressable 
            className="flex-1 items-center p-4 rounded-xl bg-primary-blue shadow-md" 
            disabled={busy} 
            onPress={onSubmit}
          >
            {busy ? <ActivityIndicator color="#FFFFFF"/> : <Text className="text-neutral-0 font-bold text-base">Update</Text>}
          </Pressable>
        </View>
      </View>
    </View>
  );
}