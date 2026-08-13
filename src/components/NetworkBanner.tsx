import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { View, Text } from 'react-native';

export function NetworkBanner() {
  const { isConnected } = useNetworkStatus();
  // console.log(isConnected);

  if (isConnected === false) {
    return (
      <View className="bg-[#e53935] py-1.5 items-center">
        <Text className="text-white font-semibold">
          No Internet connection found.
        </Text>
      </View>
    );
  }
  return null;
}