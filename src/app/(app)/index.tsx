import 'react-native-url-polyfill/auto';
import React, {useCallback, useEffect, useMemo} from 'react';
import {View, Text, FlatList} from 'react-native';
import {useRouter} from 'expo-router';
import {useAuth} from '@context/AuthContext';
import {StudentItem} from '@components/StudentItem';
import {useStudentsQuery} from '@hooks/useStudents';

export default function IndexScreen() {
  const {user} = useAuth();
  const router = useRouter();
  
  const {
    data,
    isLoading: loading,
    refetch: refresh,
  } = useStudentsQuery();

  const items = useMemo(() => {
    return data?.items || [];
  }, [data]);

  const renderItem = useCallback(({item, index}: {item: typeof items[0]; index: number}) => (
    <StudentItem item={item} index={index} />
  ), []);

  if (!user) return null;

  useEffect(() => {
    if (user && user.role === 'student') {
      router.replace('/(app)/routes');
    }
  }, [user, router]);

  if (user.role === 'student') {
    return null;
  }

  return (
    <View className="flex-1 bg-neutral-50">
      
      {/*<View className="flex-row gap-3 p-4">*/}
      {/*  <Pressable*/}
      {/*    className="flex-1 p-4 rounded-xl items-center justify-center bg-neutral-400 border border-border-default"*/}
      {/*    onPress={() => router.push('/(app)/change-password')}*/}
      {/*  >*/}
      {/*    <Text className="text-neutral-0 font-bold text-sm">Change password</Text>*/}
      {/*  </Pressable>*/}
      {/*  <Pressable*/}
      {/*    className="flex-1 p-4 rounded-xl items-center justify-center bg-primary-blue shadow-sm"*/}
      {/*    onPress={() => router.push('/(app)/register-user')}*/}
      {/*  >*/}
      {/*    <Text className="text-neutral-0 font-bold text-sm">Register user</Text>*/}
      {/*  </Pressable>*/}
      {/*</View>*/}
      
      <FlatList
        data={items}
        refreshing={loading}
        onRefresh={() => refresh()}
        keyExtractor={(it) => it.id}
        renderItem={renderItem}
        removeClippedSubviews={false}
        scrollEventThrottle={16}
        disableVirtualization={false}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        updateCellsBatchingPeriod={50}
        ListEmptyComponent={
          !loading ? (
            <View className="items-center justify-center py-[60px]">
              <Text className="text-text-secondary text-lg font-semibold mb-2">No students yet</Text>
              <Text className="text-text-tertiary text-sm">Register your first student to get started</Text>
            </View>
          ) : null
        }
        contentContainerStyle={{paddingBottom: 30, paddingTop: 12}}
      />
    </View>
  );
}