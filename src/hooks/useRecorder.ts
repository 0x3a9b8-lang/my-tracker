import * as Location from 'expo-location';
import {useEffect, useRef, useState} from 'react';
import {api} from '@api/api';
import {haversine} from '@utils/haversine';

export function useRecorder(studentId: string | null) {
  const [routeId, setRouteId] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const bufferRef = useRef<any[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null); // TS fix
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null); // Heartbeat during pause
  const subRef = useRef<Location.LocationSubscription | null>(null);
  const [distance, setDistance] = useState(0);
  const last = useRef<{ latitude: number; longitude: number } | null>(null);
  const routeIdRef = useRef<string | null>(null);
  const distanceRef = useRef<number>(0);
  const recordingRef = useRef<boolean>(false);
  const lastHeartbeatPointRef = useRef<{ ts: string; lat: number; lng: number; speed?: number | null; accuracy?: number | null; heading?: number | null } | null>(null);

  const start = async () => {
    if (!studentId || recording) return;
    const {status} = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') throw new Error('Location permission is required');

    const r = await api.startRoute(studentId);
    if (!r?.routeId) throw new Error('Failed to start route');
    setRouteId(r.routeId);
    routeIdRef.current = r.routeId;
    setRecording(true);
    recordingRef.current = true;
    setDistance(0);
    distanceRef.current = 0;
    last.current = null;

    subRef.current = await Location.watchPositionAsync(
      {accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 10000},
      (loc) => {
        const p = {
          ts: new Date().toISOString(),
          lat: loc.coords.latitude, lng: loc.coords.longitude,
          speed: loc.coords.speed, accuracy: loc.coords.accuracy, heading: loc.coords.heading,
        };
        bufferRef.current.push(p);
        // Store last point for heartbeat during pause
        lastHeartbeatPointRef.current = p;
        const cur = {latitude: p.lat, longitude: p.lng};
        if (last.current) {
          const newDist = haversine(last.current!, cur);
          setDistance((d) => {
            const total = d + newDist;
            distanceRef.current = total;
            return total;
          });
        }
        last.current = cur;
      }
    );

    timerRef.current = setInterval(flush, 10000);
  };
  
  // Send heartbeat point during pause to prevent auto-stop
  const sendHeartbeat = async () => {
    const currentRouteId = routeIdRef.current;
    const lastPoint = lastHeartbeatPointRef.current;
    
    if (!currentRouteId || !lastPoint) return;
    
    try {
      // Send the last known point as heartbeat
      await api.appendPoints(currentRouteId, [lastPoint]);
    } catch {
      // Ignore errors - heartbeat is best effort
    }
  };

  const flush = async () => {
    const currentRouteId = routeIdRef.current;
    if (!currentRouteId || bufferRef.current.length === 0) return;
    const batch = bufferRef.current.splice(0, bufferRef.current.length);
    try {
      await api.appendPoints(currentRouteId, batch);
    } catch { /* ignore */}
  };

  function pause() {
    if (!recording || paused) return;
    setPaused(true);
    subRef.current?.remove();
    subRef.current = null;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    flush();
    
    // Start heartbeat timer during pause (every 10 minutes to prevent auto-stop)
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
    }
    heartbeatTimerRef.current = setInterval(sendHeartbeat, 10 * 60 * 1000); // 10 minutes
    // Send initial heartbeat immediately
    sendHeartbeat();
  }

  const resume = async () => {
    if (!recording || !paused || !routeId) return;
    setPaused(false);
    
    subRef.current = await Location.watchPositionAsync(
      {accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 10000},
      (loc) => {
        const p = {
          ts: new Date().toISOString(),
          lat: loc.coords.latitude, lng: loc.coords.longitude,
          speed: loc.coords.speed, accuracy: loc.coords.accuracy, heading: loc.coords.heading,
        };
        bufferRef.current.push(p);
        // Store last point for heartbeat during pause
        lastHeartbeatPointRef.current = p;
        const cur = {latitude: p.lat, longitude: p.lng};
        if (last.current) {
          const newDist = haversine(last.current!, cur);
          setDistance((d) => {
            const total = d + newDist;
            distanceRef.current = total;
            return total;
          });
        }
        last.current = cur;
      }
    );

    timerRef.current = setInterval(flush, 10000);
    
    // Stop heartbeat timer when resuming
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
  };

  const stop = async () => {
    await flush();
    subRef.current?.remove();
    subRef.current = null;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
    if (routeId) await api.stopRoute(routeId, Math.round(distance));
    setRecording(false);
    recordingRef.current = false;
    setPaused(false);
    setRouteId(null);
    routeIdRef.current = null;
    lastHeartbeatPointRef.current = null;
  };

  useEffect(() => {
    return () => {
      // Cleanup on unmount - stop recording if active
      const currentRouteId = routeIdRef.current;
      const currentDistance = distanceRef.current;
      const isRecording = recordingRef.current;
      
      if (isRecording && currentRouteId) {
        // Flush any remaining points and stop route
        flush().then(() => {
          // Try to stop route, but don't wait for it
          if (currentRouteId) {
            api.stopRoute(currentRouteId, Math.round(currentDistance)).catch(() => {
              // Ignore errors during cleanup
            });
          }
        }).catch(() => {
          // Ignore errors during cleanup
        });
      }
      subRef.current?.remove();
      if (timerRef.current) clearInterval(timerRef.current);
      if (heartbeatTimerRef.current) clearInterval(heartbeatTimerRef.current);
    };
  }, []);

  return {routeId, recording, paused, start, pause, resume, stop, distance};
}