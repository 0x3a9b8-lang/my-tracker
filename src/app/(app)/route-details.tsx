import {useLocalSearchParams} from 'expo-router';
import {useEffect, useRef, useState} from 'react';
import {View, Text, Pressable} from 'react-native';
import MapView, {Marker, Polyline, PROVIDER_GOOGLE, LatLng} from 'react-native-maps';
import {Ionicons} from '@expo/vector-icons';
import {api} from '@api/api';
import {primary, semantic} from '@constants/Colors';
import {formatDateEuropean} from '@utils/date';
import {isIOS} from '@utils/platform';
import clsx from 'clsx';

export default function RouteDetails() {
  const {id} = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<any | null>(null);
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null); // TS fix
  const isLoadingRef = useRef(false);

  const load = async () => {
    if (isLoadingRef.current) return; // Prevent concurrent requests
    isLoadingRef.current = true;
    const routeId = String(id);
    try {
      const route = await api.getRoute(routeId, 5000);
      if (!route) {
        setData(null);
        return;
      }
      const normalized = {
        ...route,
        distance_m: Number(route.distance_m || 0),
        points: (route.points || []).map((p: any) => ({
          ...p,
          lat: Number(p.lat),
          lng: Number(p.lng),
        })),
      };
      setData(normalized);
    } catch (e) {
      console.warn('[RouteDetails] load failed', e);
      setData(null);
    } finally {
      isLoadingRef.current = false;
    }
  };

  useEffect(() => {
    load();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [id]);

  useEffect(() => {
    if (!data) return;
    // Clear existing interval before creating new one
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (!data.stopped_at) {
      timerRef.current = setInterval(load, 7000);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [data?.stopped_at]);

  if (!data) return (
    <View className="flex-1 items-center justify-center bg-neutral-50">
      <Text className="text-text-secondary text-base font-semibold">Loading…</Text>
    </View>
  );

  const coords: LatLng[] = (data.points || []).map((p: any) => ({latitude: Number(p.lat), longitude: Number(p.lng)}));
  const start = coords[0], end = coords[coords.length - 1];

  return (
    <View className="flex-1">
      <MapView
        style={{ flex: 1 }}
        provider={PROVIDER_GOOGLE}
        initialRegion={start ? {
          latitude: start.latitude,
          longitude: start.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02
        } : undefined}
        liteMode={false}
        scrollEnabled
        zoomEnabled
        rotateEnabled
        pitchEnabled
      >
        {coords.length > 1 && <Polyline coordinates={coords} strokeWidth={6} strokeColor={primary.blue} />}
        {start && <Marker coordinate={start} title="Start" pinColor={semantic.success} />}
        {end && <Marker coordinate={end} title="Finish" pinColor={semantic.error} />}
      </MapView>


      {isSummaryExpanded ? (
        <View className={clsx('absolute left-5 right-5 bg-neutral-0 p-6 rounded-3xl z-[9] shadow-lg', isIOS ? 'bottom-[30px]' : 'bottom-[10px]')} pointerEvents="box-none">
          <Pressable
            onPress={() => setIsSummaryExpanded(!isSummaryExpanded)}
            className="flex-row justify-between items-center mb-5"
            pointerEvents="auto"
          >
            <Text className="text-text-primary font-extrabold text-[22px]">Lesson Summary</Text>
            <Ionicons name="chevron-down" size={20} color="#6B7280" />
          </Pressable>

          <View pointerEvents="auto">
            <View className="flex-row gap-3 mb-5">
              <View className="flex-1 bg-primary-blue-light rounded-2xl p-4 items-center">
                <Text className="text-[28px] mb-2">📍</Text>
                <Text className="text-text-primary text-[28px] font-black mb-1">{coords.length}</Text>
                <Text className="text-text-secondary text-xs font-semibold">Points</Text>
              </View>
              <View className="flex-1 bg-primary-blue-light rounded-2xl p-4 items-center">
                <Text className="text-[28px] mb-2">📏</Text>
                <Text className="text-text-primary text-[28px] font-black mb-1">{((data.distance_m || 0) / 1000).toFixed(1)}</Text>
                <Text className="text-text-secondary text-xs font-semibold">km</Text>
              </View>
            </View>

            <View className="gap-3">
              <View className="flex-row justify-between items-center pb-3 border-b border-border-light">
                <Text className="text-text-secondary text-sm font-semibold">Started</Text>
                <Text className="text-text-primary text-sm font-bold">{formatDateEuropean(data.started_at)}</Text>
              </View>
              {data.stopped_at && (
                <View className="flex-row justify-between items-center pb-3 border-b border-border-light">
                  <Text className="text-text-secondary text-sm font-semibold">Ended</Text>
                  <Text className="text-text-primary text-sm font-bold">{formatDateEuropean(data.stopped_at)}</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      ) : (
        <Pressable
          onPress={() => setIsSummaryExpanded(true)}
          className={clsx('absolute right-5 w-14 h-14 rounded-full bg-primary-blue justify-center items-center z-[9] shadow-lg', isIOS ? 'bottom-[40px]' : 'bottom-5')}
          pointerEvents="auto"
        >
          <Ionicons name="information-circle-outline" size={24} color="#FFFFFF" />
        </Pressable>
      )}
    </View>
  );
}
