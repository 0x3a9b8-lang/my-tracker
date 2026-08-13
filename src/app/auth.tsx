import React, {useState} from 'react';
import {KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View} from 'react-native';
import {Redirect} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useAuth} from '@context/AuthContext';
import {normalizePhone} from '@utils/phone';
import clsx from 'clsx';


export default function AuthScreen() {
  const [phone, setPhone] = useState('');
  const [carNumber, setCarNumber] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [phoneKeyboard, setPhoneKeyboard] = useState<'phone-pad' | 'default'>('phone-pad');
  const {user, loading, login} = useAuth();

  if (loading) return null;
  if (user && user.role === 'admin') return <Redirect href={{pathname: '/'}}/>;
  if (user && user.role === 'student') return <Redirect href={{pathname: '/routes'}}/>;

  function validatePhone(phoneValue: string): {valid: boolean; error?: string} {
    const trimmed = phoneValue.trim();
    if (!trimmed) {
      return {valid: false, error: 'Phone number is required'};
    }
    if (trimmed.toLowerCase() === 'admin') {
      return {valid: true};
    }
    const normalized = normalizePhone(trimmed);
    if (normalized.length < 7) {
      return {valid: false, error: 'Phone number must be at least 7 digits'};
    }
    if (normalized.length > 15) {
      return {valid: false, error: 'Phone number is too long'};
    }
    return {valid: true};
  }

  function validateCarNumber(carNumberValue: string): {valid: boolean; error?: string} {
    const trimmed = carNumberValue.trim();
    if (!trimmed) {
      return {valid: false, error: 'Car number is required'};
    }
    
    const onlyCapsAndDigits = /^[A-Z0-9]+$/.test(trimmed);
    
    if (onlyCapsAndDigits) {
      if (trimmed.length < 2) {
        return {valid: false, error: 'Car number is too short'};
      }
      return {valid: true};
    }
    
    return {valid: true};
  }

  function handlePhoneChange(value: string) {
    setPhone(value);
    if (msg) setMsg(null);
  }

  function handleCarNumberChange(value: string) {
    setCarNumber(value);
    if (msg) setMsg(null);
  }

  const onLogin = async () => {
    setBusy(true);
    setMsg(null);

    const phoneTrimmed = phone.trim();
    const carNumberTrimmed = carNumber.trim();

    const phoneValidation = validatePhone(phoneTrimmed);
    if (!phoneValidation.valid) {
      setMsg(phoneValidation.error || 'Please check your phone number');
      setBusy(false);
      return;
    }

    const carNumberValidation = validateCarNumber(carNumberTrimmed);
    if (!carNumberValidation.valid) {
      setMsg(carNumberValidation.error || 'Please check your car number');
      setBusy(false);
      return;
    }

    try {
      await login(phoneTrimmed, carNumberTrimmed);
    } catch (e: any) {
      const errorMessage = e?.message || e?.error?.message || 'Login failed. Please check your credentials.';
      setMsg(errorMessage);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-neutral-50"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <ScrollView
        contentContainerStyle={{flexGrow: 1, justifyContent: 'center', padding: 24}}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center mb-10">
          <View className="mb-4">
            <View className="w-20 h-20 rounded-full bg-primary-blue justify-center items-center shadow-lg">
              <Text className="text-[42px] font-black text-neutral-0">P</Text>
            </View>
          </View>
          <Text className="text-[32px] font-black text-text-primary tracking-wide mb-1">POWER</Text>
          <Text className="text-base font-semibold tracking-[3px] text-text-secondary">TRACKER</Text>
        </View>
        
        <View className="bg-neutral-0 rounded-3xl p-7 shadow-lg">
          <Text className="text-2xl font-extrabold self-center text-text-primary mb-1.5">Welcome</Text>
          <Text className="text-[15px] text-text-secondary self-center mb-1.5">Sign in to continue</Text>

          <View className="mb-5">
            <Text className="text-sm font-semibold text-text-primary mb-2">Phone</Text>
            <View className="relative justify-center">
              <TextInput
                placeholder="Enter your phone number"
                className="bg-neutral-50 border-[1.5px] border-border-default text-text-primary p-4 pr-12 rounded-xl text-base"
                value={phone}
                onChangeText={handlePhoneChange}
                keyboardType={phoneKeyboard}
                placeholderTextColor="#9CA3AF"
                editable={!busy}
              />
              <Pressable
                className="absolute right-3 top-0 bottom-0 justify-center items-center"
                style={({pressed}) => pressed && { opacity: 0.7 }}
                onPress={() => setPhoneKeyboard((prev) => (prev === 'phone-pad' ? 'default' : 'phone-pad'))}
              >
                <Ionicons
                  name={phoneKeyboard === 'phone-pad' ? 'keypad-outline' : 'text-outline'}
                  size={18}
                  color="#6B7280"
                />
              </Pressable>
            </View>
          </View>

          <View className="mb-5">
            <Text className="text-sm font-semibold text-text-primary mb-2">Car Number</Text>
            <TextInput
              placeholder="Enter your car number"
              className="bg-neutral-50 border-[1.5px] border-border-default text-text-primary p-4 rounded-xl text-base"
              value={carNumber}
              onChangeText={handleCarNumberChange}
              autoCapitalize="characters"
              placeholderTextColor="#9CA3AF"
              editable={!busy}
            />
          </View>

          {!!msg && <Text className="text-semantic-error mb-3 text-sm font-medium text-center">{msg}</Text>}

          <Pressable
            disabled={busy}
            onPress={onLogin}
            className={clsx('p-[18px] rounded-xl items-center mt-2 bg-primary-blue shadow-md', busy && 'opacity-60')}
            style={({pressed}) => pressed && !busy && { opacity: 0.6 }}
          >
            <Text className="text-neutral-0 font-bold text-base tracking-wide">{busy ? 'Logging in...' : 'Login'}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
