import {useRouter} from 'expo-router';
import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, BackHandler, Pressable, Text, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import MapView, {LatLng, Marker, Polyline, PROVIDER_GOOGLE, Region} from 'react-native-maps';
import * as Location from 'expo-location';
import {useAuth} from '@context/AuthContext';
import {useRecorder} from '@hooks/useRecorder';
import {api} from '@api/api';
import {primary} from '@constants/Colors';
import {Ionicons} from '@expo/vector-icons';
import {isIOS} from '@utils/platform';
import clsx from 'clsx';
import {useInvalidateRoutes} from '@hooks/useRoutes';

export default function RecordRouteScreen() {
  const {user} = useAuth();
  const router = useRouter();
  const navigation = useNavigation();
  const studentId = user?.id || '';
  const invalidateRoutes = useInvalidateRoutes();
  
  const [starting, setStarting] = useState(false);
  const [stopping, setStopping] = useState(false);
  const {recording, paused, start: recStart, pause: recPause, resume: recResume, stop: recStop, distance, routeId} = useRecorder(studentId || null);
  
  const [region, setRegion] = useState<Region | null>(null);
  const [path, setPath] = useState<LatLng[]>([]);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [pausedTime, setPausedTime] = useState<number>(0);
  const [totalPausedDuration, setTotalPausedDuration] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const timeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Check for stuck recordings on mount and focus
  const checkForStuckRecording = React.useCallback(async () => {
    if (!studentId || recording) return; // Skip if already recording or no studentId
    
    try {
      const routes = await api.listRoutes(studentId);
      const activeRoute = routes?.items?.find((r: any) => !r.stopped_at);
      
      if (activeRoute) {
        // Found an active route but we're not recording - this means recording got stuck
        console.warn('[RecordRoute] Found stuck recording, stopping route:', activeRoute.id);
        try {
          await api.stopRoute(activeRoute.id, Number(activeRoute.distance_m || 0));
          console.log('[RecordRoute] Stuck route stopped successfully');
        } catch (error: any) {
          console.error('[RecordRoute] Failed to stop stuck route:', error?.message || error);
        }
      }
    } catch (error) {
      // Ignore errors during check
      console.warn('[RecordRoute] Failed to check for stuck recordings:', error);
    }
  }, [studentId, recording]);

  useEffect(() => {
    checkForStuckRecording();
  }, []); // Run once on mount

  useFocusEffect(
    React.useCallback(() => {
      checkForStuckRecording();
    }, [checkForStuckRecording])
  );

  useEffect(() => {
    (async () => {
      const {status} = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({accuracy: Location.Accuracy.High});
        const r: Region = {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        };
        setRegion(r);
        setPath([{latitude: r.latitude, longitude: r.longitude}]);
      }
    })();
  }, []);

  useEffect(() => {
    if (recording && !paused && !startTime) {
      const now = new Date();
      setStartTime(now);
      setTotalPausedDuration(0);
      setElapsedSeconds(0);
      // Show start info modal
      router.push({
        pathname: '/(app)/info-modal',
        params: {
          icon: 'checkmark-circle',
          iconColor: primary.blue,
          title: 'Recording Started',
          reminders: JSON.stringify([
            'Keep the app open for best results',
            'Ensure stable internet connection',
            'Use pause for breaks longer than a few minutes',
            'Route will auto-stop after 2 hours',
          ]),
          autoCloseAfter: String(7 * 1000), // 7 seconds
        },
      });
    } else if (!recording && startTime) {
      setStartTime(null);
      setTotalPausedDuration(0);
      setPausedTime(0);
      setElapsedSeconds(0);
      if (timeIntervalRef.current) {
        clearInterval(timeIntervalRef.current);
        timeIntervalRef.current = null;
      }
    }
  }, [recording, paused, startTime]);

  // Update elapsed time every second
  useEffect(() => {
    if (recording && startTime && !paused) {
      timeIntervalRef.current = setInterval(() => {
        const now = Date.now();
        const elapsed = Math.floor((now - startTime.getTime() - totalPausedDuration - (pausedTime ? now - pausedTime : 0)) / 1000);
        setElapsedSeconds(elapsed);
      }, 1000);
    } else {
      if (timeIntervalRef.current) {
        clearInterval(timeIntervalRef.current);
        timeIntervalRef.current = null;
      }
    }
    
    return () => {
      if (timeIntervalRef.current) {
        clearInterval(timeIntervalRef.current);
        timeIntervalRef.current = null;
      }
    };
  }, [recording, startTime, paused, totalPausedDuration, pausedTime]);

  const MAX_PAUSE_TIME_MS = 30 * 60 * 1000; // 30 minutes max pause time

  useEffect(() => {
    if (paused && recording && startTime && !pausedTime) {
      setPausedTime(Date.now());
      // Show pause info modal
      router.push({
        pathname: '/(app)/info-modal',
        params: {
          icon: 'pause-circle',
          iconColor: '#EAB308', // yellow-500
          title: 'Recording Paused',
          reminders: JSON.stringify([
            'Pause time should not exceed 30 minutes',
            'Route will auto-stop if paused for more than 30 minutes',
            'Resume promptly to continue recording',
          ]),
          autoCloseAfter: String(7 * 1000), // 7 seconds
        },
      });
    } else if (!paused && pausedTime) {
      const pauseDuration = Date.now() - pausedTime;
      setTotalPausedDuration(prev => prev + pauseDuration);
      setPausedTime(0);
    }
  }, [paused, recording, startTime, pausedTime]);

  useEffect(() => {
    if (!recording || !routeId || paused) return;
    
    const loadPath = async () => {
      try {
        const route = await api.getRoute(routeId, 5000);
        if (route?.points && route.points.length > 0) {
          const coords: LatLng[] = route.points.map((p: any) => ({
            latitude: Number(p.lat),
            longitude: Number(p.lng),
          }));
          setPath(coords);
          if (coords.length > 0) {
            const lastPoint = coords[coords.length - 1];
            setRegion({
              latitude: lastPoint.latitude,
              longitude: lastPoint.longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            });
          }
        }
      } catch (e) {
        // ignore
      }
    };

    loadPath();
    const interval = setInterval(loadPath, 3000);
    return () => clearInterval(interval);
  }, [recording, routeId, paused]);

  // Prevent back button during recording (hardware back button on Android)
  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        if (recording) {
          Alert.alert(
            'Stop Recording?',
            'You are currently recording a route. Do you want to stop and save it, or cancel and discard?',
            [
              {
                text: 'Cancel',
                style: 'cancel',
                onPress: () => {},
              },
              {
                text: 'Discard',
                style: 'destructive',
                onPress: handleStop,
              },
              {
                text: 'Stop & Save',
                onPress: handleStop,
              },
            ]
          );
          return true; // Prevent default back behavior
        }
        return false; // Allow default back behavior
      };

      const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => backHandler.remove();
    }, [recording, router, recStop])
  );

  // Override header back button to call handleStop if recording
  useEffect(() => {
    const handleBackPress = () => {
      if (recording) {
        // If recording, call handleStop instead of just going back
        handleStop();
      } else {
        // If not recording, just go back normally
        router.back();
      }
    };

    navigation.setOptions({
      headerLeft: () => (
        <Pressable onPress={handleBackPress} hitSlop={10}>
          <Ionicons name="chevron-back" size={24} color={'#1E63DA'}/>
        </Pressable>
      ),
    });
  }, [navigation, recording, router]);

  const handleStart = async () => {
    try {
      setStarting(true);
      await recStart();
      setPath([]);
      const loc = await Location.getCurrentPositionAsync({accuracy: Location.Accuracy.High});
      const r: Region = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
      setRegion(r);
      setPath([{latitude: r.latitude, longitude: r.longitude}]);
    } catch (e: any) {
      Alert.alert('Start error', e?.message || String(e));
    } finally {
      setStarting(false);
    }
  };

  const handleStop = React.useCallback(async () => {
    try {
      setStopping(true);
      await recStop();
      invalidateRoutes(studentId);
      router.back();
    } catch (e: any) {
      console.error('[RecordRoute] handleStop → Error:', e);
      Alert.alert('Stop error', e?.message || String(e));
    } finally {
      setStopping(false);
    }
  }, [recStop, router]);

  // Check if pause time exceeds maximum and auto-stop
  useEffect(() => {
    if (!paused || !recording || !pausedTime) return;

    const checkPauseTime = () => {
      const currentPauseDuration = Date.now() - pausedTime;
      if (currentPauseDuration > MAX_PAUSE_TIME_MS) {
        // Pause exceeded maximum time - auto-stop and navigate
        handleStop().catch((error: any) => {
          console.error('[RecordRoute] Auto-stop on max pause failed:', error);
        });
      }
    };

    // Check immediately
    checkPauseTime();
    
    // Check every minute
    const interval = setInterval(checkPauseTime, 60 * 1000);
    
    return () => clearInterval(interval);
  }, [paused, recording, pausedTime]);

  const initialRegion: Region | undefined =
    region ??
    (path[0]
      ? {latitude: path[0].latitude, longitude: path[0].longitude, latitudeDelta: 0.02, longitudeDelta: 0.02}
      : undefined);

  // Format time for display (MM:SS or HH:MM:SS)
  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View className="flex-1 bg-neutral-50">

      <View className="flex-1">
        {initialRegion && (
          <MapView
            style={{flex: 1}}
            provider={PROVIDER_GOOGLE}
            initialRegion={initialRegion}
            region={region || undefined}
            liteMode={false}
            scrollEnabled
            zoomEnabled
            rotateEnabled
            pitchEnabled
          >
            {path.length > 1 && <Polyline coordinates={path} strokeWidth={5} strokeColor={primary.blue} />}
            {path.length > 0 && <Marker coordinate={path[path.length - 1]} title="You" />}
          </MapView>
        )}
      </View>

      <View className={clsx('absolute left-0 right-0 items-center px-5', isIOS ? 'bottom-[44px]' : 'bottom-6')}>
        {recording ? (
          <View className="flex-row gap-3 w-full">
            <Pressable
              className={clsx('flex-1 h-14 rounded-2xl items-center justify-center shadow-lg', paused ? 'bg-primary-blue' : 'bg-yellow-500', stopping && 'opacity-60')}
              disabled={stopping}
              onPress={paused ? recResume : recPause}
            >
              {paused ? (
                <Text className="text-neutral-0 font-extrabold text-base">Continue</Text>
              ) : (
                <Ionicons 
                  name="pause" 
                  size={24} 
                  color="#FFFFFF" 
                />
              )}
            </Pressable>
            <Pressable
              className={clsx('flex-1 h-14 rounded-2xl items-center justify-center bg-semantic-error shadow-lg', stopping && 'opacity-60')}
              disabled={stopping}
              onPress={handleStop}
            >
              {stopping ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text className="text-neutral-0 font-extrabold text-base">Stop</Text>
              )}
            </Pressable>
          </View>
        ) : (
          <Pressable
            className={clsx('h-14 rounded-2xl items-center justify-center bg-primary-blue shadow-lg w-full', starting && 'opacity-60')}
            disabled={starting}
            onPress={handleStart}
          >
            {starting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text className="text-neutral-0 font-extrabold text-base">Start Recording</Text>
            )}
          </Pressable>
        )}
      </View>

      {recording && (
        <View className={clsx('absolute left-5 right-5 bg-neutral-0 rounded-2xl p-4 shadow-lg', isIOS ? 'bottom-[120px]' : 'bottom-[100px]')}>
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center">
              <View className={clsx('w-3 h-3 rounded-full mr-2', paused ? 'bg-yellow-500' : 'bg-semantic-error')} />
              <Text className="text-text-primary font-extrabold text-base">
                {paused ? 'Paused' : 'Recording'}
              </Text>
            </View>
            <Text className="text-text-primary text-2xl font-black">
              {startTime ? formatTime(elapsedSeconds) : '0:00'}
            </Text>
          </View>
          <View className="flex-row gap-4">
            <View className="flex-1 bg-primary-blue-light rounded-xl p-3 items-center">
              <Text className="text-text-primary text-2xl font-black mb-1">
                {((distance || 0) / 1000).toFixed(2)}
              </Text>
              <Text className="text-text-secondary text-xs font-semibold">km</Text>
            </View>
            <View className="flex-1 bg-primary-blue-light rounded-xl p-3 items-center">
              <Text className="text-text-primary text-2xl font-black mb-1">{path.length}</Text>
              <Text className="text-text-secondary text-xs font-semibold">GPS Points</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

