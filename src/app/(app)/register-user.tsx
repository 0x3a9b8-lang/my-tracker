import {useState} from 'react';
import {View, Text, TextInput, Pressable, Alert, TouchableOpacity} from 'react-native';
import {useRouter} from 'expo-router';
import {api} from '@api/api';
import {useAuth} from '@context/AuthContext';
import {normalizePhone} from '@utils/phone';
import {useInvalidateStudents} from '@hooks/useStudents';
import clsx from 'clsx';

export default function RegisterUserScreen() {
  const {user} = useAuth();
  const router = useRouter();
  const invalidateStudents = useInvalidateStudents();
  const [carNumber, setCarNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user || user.role !== 'admin') return (
    <View className="flex-1 bg-black/70 justify-center items-center">
      <Text className="text-neutral-0">Forbidden</Text>
    </View>
  );

  function validatePhone(phoneValue: string): boolean {
    const normalized = normalizePhone(phoneValue);
    return normalized.length >= 3 && normalized.length <= 15;
  }

  function validateEmail(emailValue: string): boolean {
    if (!emailValue.trim()) return true;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(emailValue.trim().toLowerCase());
  }

  const onSubmit = async () => {
    const carNumberTrimmed = carNumber.trim();
    const phoneTrimmed = phone.trim();
    const emailTrimmed = email.trim();

    if (!carNumberTrimmed || !phoneTrimmed) {
      Alert.alert('Missing data', 'Car number and phone are required');
      return;
    }

    if (!validatePhone(phoneTrimmed)) {
      Alert.alert('Validation error', 'Please enter a valid phone number');
      return;
    }

    if (emailTrimmed && !validateEmail(emailTrimmed)) {
      Alert.alert('Validation error', 'Please enter a valid email address');
      return;
    }

    setBusy(true);
    try {
      await api.createStudent(carNumberTrimmed, phoneTrimmed);
      invalidateStudents();
      Alert.alert('Success', 'User registered', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert('Error', e?.message || String(e));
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
            <Text className="text-[32px]">🚗</Text>
          </View>
          <Text className="font-extrabold text-text-primary mb-1.5 text-2xl text-center">Register New Student</Text>
          <Text className="text-text-secondary text-sm text-center">Add student information to track their routes</Text>
        </View>
        
        <View className="mb-5">
          <Text className="text-sm font-semibold text-text-primary mb-2">Car Number *</Text>
          <TextInput
            placeholder="Enter car number"
            className="bg-neutral-50 border-[1.5px] border-border-default text-text-primary p-4 rounded-xl text-base"
            value={carNumber}
            onChangeText={setCarNumber}
            autoCapitalize="characters"
            placeholderTextColor="#9CA3AF"
          />
        </View>
        
        <View className="mb-5">
          <Text className="text-sm font-semibold text-text-primary mb-2">Phone *</Text>
          <TextInput
            placeholder="Enter phone number"
            className="bg-neutral-50 border-[1.5px] border-border-default text-text-primary p-4 rounded-xl text-base"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholderTextColor="#9CA3AF"
          />
        </View>
        
        <View className="mb-5">
          <Text className="text-sm font-semibold text-text-primary mb-2">Email</Text>
          <TextInput
            placeholder="Enter email (optional)"
            className="bg-neutral-50 border-[1.5px] border-border-default text-text-primary p-4 rounded-xl text-base"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            placeholderTextColor="#9CA3AF"
          />
        </View>
        
        <Pressable 
          disabled={busy} 
          onPress={onSubmit} 
          className={clsx('p-[18px] rounded-xl items-center mt-2 bg-primary-blue shadow-md', busy && 'opacity-60')}
        > 
          <Text className="text-neutral-0 font-bold text-base">{busy ? 'Creating...' : 'Create Student'}</Text>
        </Pressable>
      </View>
    </View>
  );
}


