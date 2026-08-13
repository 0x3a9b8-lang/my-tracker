import {useInfiniteQuery, useQueryClient} from '@tanstack/react-query';
import {api} from '@api/api';

const PAGE_SIZE = 25;

export function useRoutesQuery(studentId: string | null) {
  return useInfiniteQuery({
    queryKey: ['routes', studentId],
    queryFn: async ({pageParam = 0}) => {
      if (!studentId) return {items: [], hasMore: false, total: 0};
      const result = await api.listRoutes(studentId, PAGE_SIZE, pageParam);
      return {
        items: (result?.items || []).map((item: any) => ({
          ...item,
          distance_m: Number(item?.distance_m || 0),
          stopped_at: item?.stopped_at || null, // Explicitly preserve stopped_at
        })),
        hasMore: result?.hasMore ?? false,
        total: result?.total ?? 0,
      };
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.length * PAGE_SIZE;
    },
    enabled: !!studentId,
    initialPageParam: 0,
  });
}

export function useInvalidateRoutes() {
  const queryClient = useQueryClient();
  
  return (studentId?: string | null) => {
    if (studentId) {
      queryClient.invalidateQueries({queryKey: ['routes', studentId]});
    } else {
      queryClient.invalidateQueries({queryKey: ['routes']});
    }
  };
}

