import React from 'react';
import {Pressable, Text, View} from 'react-native';
import {useRouter} from 'expo-router';
import {formatDateEuropean} from '@utils/date';

type RouteItemProps = {
  item: {
    id: string;
    started_at: string;
    stopped_at?: string;
    distance_m?: number;
    studentId?: string;
  };
  index?: number;
};

function RouteItemComponent({item, index}: RouteItemProps) {
  const router = useRouter();
  
  // Memoize formatted date and distance to avoid recalculation on every render
  const formattedDate = React.useMemo(() => formatDateEuropean(item.started_at), [item.started_at]);
  const formattedDistance = React.useMemo(() => ((item.distance_m || 0) / 1000).toFixed(2), [item.distance_m]);
  
  const handlePress = React.useCallback(() => {
    router.push({ pathname: '/(app)/route-details', params: { id: item.id } });
  }, [router, item.id]);

  return (
    <Pressable
      className="bg-neutral-0 mx-5 mb-3 rounded-2xl p-4 flex-row items-center shadow-md"
      style={{backgroundColor: '#FFFFFF'}}
      onPress={handlePress}
    >
      <View className="w-12 h-12 rounded-full bg-primary-blue-light justify-center items-center mr-3">
        {index !== undefined ? (
          <Text className="text-text-primary font-extrabold text-base">{index + 1}</Text>
        ) : (
          <Text className="text-2xl">📍</Text>
        )}
      </View>
      <View className="flex-1">
        <Text className="text-text-primary font-bold text-base mb-1">{formattedDate}</Text>
        <Text className="text-text-secondary text-sm font-medium">{formattedDistance} km</Text>
      </View>
      <Text className="text-text-tertiary text-[28px] font-light">›</Text>
    </Pressable>
  );
}

// Memoize component to prevent unnecessary re-renders
// React.memo comparison function: return true if props are equal (skip re-render)
export const RouteItem = React.memo(RouteItemComponent, (prevProps, nextProps) => {
  // Deep comparison of item properties
  const prev = prevProps.item;
  const next = nextProps.item;
  
  // If IDs are different, definitely need to re-render
  if (prev.id !== next.id) return false;
  
  // Compare all relevant fields
  if (prev.started_at !== next.started_at) return false;
  if (prev.stopped_at !== next.stopped_at) return false;
  if (prev.distance_m !== next.distance_m) return false;
  if (prev.studentId !== next.studentId) return false;
  if (prevProps.index !== nextProps.index) return false;
  
  // All props are equal, skip re-render
  return true;
});

