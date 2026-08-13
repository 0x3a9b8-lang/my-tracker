import {Pressable, Text, View} from 'react-native';
import {useRouter} from 'expo-router';

type StudentItemProps = {
  item: {
    id: string;
    car_number: string;
    phone: string;
    total_km?: string;
  };
  index?: number;
};

export function StudentItem({item, index}: StudentItemProps) {
  const router = useRouter();

  return (
    <Pressable
      className="bg-neutral-0 mx-4 mb-3 rounded-2xl shadow-md"
      style={{backgroundColor: '#FFFFFF'}}
      onPress={() => router.push({
        pathname: '/(app)/routes',
        params: {studentId: item.id || '', studentName: item.phone || item.car_number || 'Unknown'}
      })}
    >
      <View className="flex-row items-center p-4">
        <View className="w-12 h-12 rounded-full bg-primary-blue justify-center items-center mr-3">
          {index !== undefined ? (
            <Text className="text-neutral-0 font-extrabold text-base">{index + 1}</Text>
          ) : (
            <Text className="text-neutral-0 text-xl font-extrabold">
              {(() => {
                const display = item.car_number || item.phone || '';
                if (!display) return '?';
                const firstChar = display.charAt(0);
                if (/[a-zA-Z0-9]/.test(firstChar)) return firstChar.toUpperCase();
                return '?';
              })()}
            </Text>
          )}
        </View>
        <View className="flex-1 mr-2">
          <Text className="text-text-primary font-bold text-base mb-1">
            {item.car_number || item.phone || 'Unknown'}
          </Text>
          <View className="flex-row items-center justify-between">
            <Text className="text-text-secondary text-sm font-medium flex-1" numberOfLines={1}>
              {item.phone || 'No phone'}
            </Text>
            {item.total_km && Number(item.total_km) > 0 && (
              <View className="flex-row items-center gap-1 bg-blue-50 px-2 py-1 rounded-lg ml-2">
                <Text className="text-text-tertiary text-xs font-medium">Total</Text>
                <Text className="text-primary-blue text-sm font-bold">
                  {Number(item.total_km).toFixed(1)} km
                </Text>
              </View>
            )}
          </View>
        </View>
        <Text className="text-text-tertiary text-[28px] font-light">›</Text>
      </View>
    </Pressable>
  );
}

