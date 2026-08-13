import {useLocalSearchParams, useRouter} from 'expo-router';
import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {useAuth} from '@context/AuthContext';
import {api} from '@api/api';
import {isIOS} from '@utils/platform';
import clsx from 'clsx';
import {RouteItem} from '@components/RouteItem';
import {CollapsibleRouteGroup} from '@components/CollapsibleRouteGroup';
import {useRoutesQuery} from '@hooks/useRoutes';
import {useQueryClient} from '@tanstack/react-query';

type RouteItem = {
  id: string;
  started_at: string;
  stopped_at?: string;
  distance_m?: number;
  studentId?: string;
};

export default function RoutesScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const navigation = useNavigation();
  const { studentId: qStudentId, studentName: qStudentName } = useLocalSearchParams<{ studentId?: string; studentName?: string }>();
  const isAdmin = user?.role === 'admin';
  const studentId = isAdmin ? String(qStudentId || '') : (user?.id || '');
  const studentName = isAdmin ? String(qStudentName || '') : '';

  const canRecord = !isAdmin && !!studentId;
  const pollRef = useRef<NodeJS.Timeout | null>(null);
  const queryClient = useQueryClient();

  const {
    data,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    refetch: refresh,
  } = useRoutesQuery(studentId || null);

  const items = useMemo(() => {
    if (!data?.pages) return [];
    return data.pages.flatMap(page => page.items);
  }, [data]);

  const totalRoutes = useMemo(() => {
    // Count finished routes from all loaded items
    // Filter by stopped_at - route is finished if stopped_at exists and is truthy
    const finishedCount = items.filter((x) => {
      const stopped = x.stopped_at;
      // More robust check: handle null, undefined, empty string, and string "null"
      if (!stopped) return false;
      if (typeof stopped === 'string') {
        const trimmed = stopped.trim();
        return trimmed !== '' && trimmed !== 'null' && trimmed !== 'undefined';
      }
      return true; // If it's a truthy non-string value (number, date, etc.)
    }).length;
    
    // Debug: log if we see discrepancy (this will help on prod too)
    if (items.length > 0 && finishedCount === 0) {
      console.log('[Routes] ⚠️ Warning: items exist but finishedCount is 0', {
        totalItems: items.length,
        sampleItem: items[0] ? {
          id: items[0].id,
          stopped_at: items[0].stopped_at,
          stopped_at_type: typeof items[0].stopped_at,
          stopped_at_value: String(items[0].stopped_at),
        } : null,
        sampleStoppedAt: items.slice(0, 5).map(x => ({
          id: x.id,
          stopped_at: x.stopped_at,
          stopped_at_type: typeof x.stopped_at,
        })),
      });
    }
    
    return finishedCount;
  }, [items]);

  const active = useMemo(() => {
    return items.find(x => !x.stopped_at) ?? null;
  }, [items]);

  const loadMore = useCallback(() => {
    if (hasMore && !loadingMore) {
      fetchNextPage();
    }
  }, [hasMore, loadingMore, fetchNextPage]);

  useLayoutEffect(() => {
    if (isAdmin && studentName) {
      navigation.setOptions({ 
        title: `Student ${studentName}`,
      });
    }
  }, [isAdmin, studentName, navigation]);

  // Polling for active route
  useEffect(() => {
    if (!active?.id || active.stopped_at) {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
      return;
    }

    const tick = async () => {
      try {
        const meta = await api.getRouteMeta(active.id);
        if (meta?.stopped_at) {
          queryClient.setQueryData(['routes', studentId], (oldData: any) => {
            if (!oldData?.pages) return oldData;
            return {
              ...oldData,
              pages: oldData.pages.map((page: any) => ({
                ...page,
                items: page.items.map((item: any) =>
                  item.id === active.id
                    ? { ...item, distance_m: Number(meta.distance_m || 0), stopped_at: meta.stopped_at }
                    : item
                ),
              })),
            };
          });
        }
      } catch {}
    };

    tick();
    pollRef.current = setInterval(tick, 10000);
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [active?.id]);

  // Separate routes into regular and empty (distance = 0 or very small)
  // IMPORTANT: Sort ALL routes first, then separate - this ensures proper ordering
  const { regularRoutes, emptyRoutes } = useMemo(() => {
    const finished = items
      .filter((x) => !!x.stopped_at)
      .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());
    
    const regular: RouteItem[] = [];
    const empty: RouteItem[] = [];
    
    finished.forEach((item) => {
      // Ensure distance is a number
      const distance = Number(item.distance_m) || 0;
      // Consider routes with distance < 10 meters as empty
      if (distance < 10) {
        empty.push(item);
      } else {
        regular.push(item);
      }
    });
    
    // Debug logging
    // console.log(`[Routes] Total finished: ${finished.length}, Regular: ${regular.length}, Empty: ${empty.length}`);
    if (empty.length > 0) {
      // console.log(`[Routes] Empty routes sample:`, empty.slice(0, 3).map(r => ({ id: r.id, distance: r.distance_m })));
    }
    
    return { regularRoutes: regular, emptyRoutes: empty };
  }, [items]);

  const totalKm = useMemo(() => {
    const finished = items.filter((x) => !!x.stopped_at);
    const totalMeters = finished.reduce((s, x) => s + (Number(x.distance_m) || 0), 0);
    return (totalMeters / 1000).toFixed(1);
  }, [items]);

  // State for collapsed/expanded empty routes group
  const [isEmptyGroupExpanded, setIsEmptyGroupExpanded] = useState(false);

  // Auto-load more pages if we only have empty routes and no regular routes yet
  // This ensures user sees meaningful routes immediately
  // Limit: only auto-load up to 3 pages to avoid infinite loop if ALL routes are empty
  const autoLoadAttemptsRef = useRef(0);
  useEffect(() => {
    if (loading || loadingMore || !hasMore) return;
    
    // If we have empty routes but no regular routes, and there are more pages - load them
    // But limit to 3 auto-load attempts to avoid infinite loop
    if (emptyRoutes.length > 0 && regularRoutes.length === 0 && hasMore && autoLoadAttemptsRef.current < 3) {
      // console.log(`[Routes] Auto-loading more pages: only empty routes found (${emptyRoutes.length}), loading next page... (attempt ${autoLoadAttemptsRef.current + 1}/3)`);
      autoLoadAttemptsRef.current += 1;
      fetchNextPage();
    }
    
    // Reset counter when we find regular routes
    if (regularRoutes.length > 0) {
      autoLoadAttemptsRef.current = 0;
    }
  }, [emptyRoutes.length, regularRoutes.length, hasMore, loading, loadingMore, fetchNextPage]);

  // Combine regular routes and empty routes group into a single list for FlatList
  const listData = useMemo(() => {
    const data: Array<{ type: 'route'; item: RouteItem; index: number } | { type: 'empty-group' }> = [];
    
    // Add regular routes with their index
    regularRoutes.forEach((item, idx) => {
      data.push({ type: 'route', item, index: idx });
    });
    
    // Add empty routes group marker if there are empty routes
    if (emptyRoutes.length > 0) {
      data.push({ type: 'empty-group' });
      // console.log(`[Routes] ✅ Added empty group to listData`);
      // console.log(`[Routes] Total listData items: ${data.length} (regular: ${regularRoutes.length}, empty group: 1)`);
      // console.log(`[Routes] Empty routes count: ${emptyRoutes.length}`);
    } else {
      // console.log(`[Routes] ⚠️ No empty routes found (regular: ${regularRoutes.length}, total finished: ${regularRoutes.length + emptyRoutes.length})`);
    }
    
    return data;
  }, [regularRoutes, emptyRoutes]);

  const renderItem = useCallback(
    ({ item: listItem }: { item: typeof listData[0] }) => {
      if (listItem.type === 'empty-group') {
        // console.log(`[Routes] Rendering empty group with ${emptyRoutes.length} routes, expanded: ${isEmptyGroupExpanded}`);
        return (
          <CollapsibleRouteGroup
            title="Empty Routes"
            count={emptyRoutes.length}
            isExpanded={isEmptyGroupExpanded}
            onToggle={() => {
              // console.log(`[Routes] Toggling empty group`);
              setIsEmptyGroupExpanded(prev => !prev);
            }}
          >
            <View>
              {emptyRoutes.map((routeItem, idx) => (
                <RouteItem key={routeItem.id} item={routeItem} index={regularRoutes.length + idx} />
              ))}
            </View>
          </CollapsibleRouteGroup>
        );
      }
      return <RouteItem item={listItem.item} index={listItem.index} />;
    },
    [regularRoutes.length, emptyRoutes, isEmptyGroupExpanded]
  );

  const keyExtractor = useCallback((item: typeof listData[0]) => {
    if (item.type === 'empty-group') {
      return 'empty-group';
    }
    return String(item.item.id);
  }, []);

  return (
    <View className="flex-1 bg-neutral-50">
      <View className="p-5 pt-3 mt-2 pb-3 flex-row justify-between items-start border-b border-border-light" pointerEvents="box-none">
        <Text className="text-text-primary text-2xl font-bold">Finished Routes</Text>
        <Text className="text-text-primary text-2xl font-medium">Total: {totalRoutes} • {totalKm} km</Text>
      </View>

      <FlatList
        data={listData}
        refreshing={loading}
        onRefresh={() => refresh()}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        removeClippedSubviews={false}
        scrollEventThrottle={16}
        disableVirtualization={false}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        updateCellsBatchingPeriod={50}
        ListEmptyComponent={!loading ? (
          <View className="items-center justify-center py-[60px]">
            <Text className="text-text-secondary text-lg font-semibold mb-2">No finished routes yet</Text>
            <Text className="text-text-tertiary text-sm">Start recording to track your routes</Text>
          </View>
        ) : null}
        ListFooterComponent={loadingMore ? (
          <View className="py-4 items-center">
            <ActivityIndicator size="small" color="#1E63DA" />
          </View>
        ) : null}
        contentContainerStyle={{paddingBottom: 100, paddingTop: 12}}
      />

      {canRecord && (
        <View className={clsx('absolute left-0 right-0 items-center', isIOS ? 'bottom-[44px]' : 'bottom-6')}>
          <Pressable
            className="w-16 h-16 rounded-full items-center justify-center bg-primary-blue shadow-lg"
            style={{backgroundColor: '#1E63DA'}}
            onPress={() => router.push('/(app)/record-route')}
          >
            <Text className="text-neutral-0 font-extrabold text-2xl">+</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
