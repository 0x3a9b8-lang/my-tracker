import {useQuery, useQueryClient} from '@tanstack/react-query';
import {api} from '@api/api';
import {useAuth} from '@context/AuthContext';

export function useStudentsQuery() {
  const {user} = useAuth();
  const isAdmin = user?.role === 'admin';
  
  return useQuery({
    queryKey: ['students'],
    queryFn: async () => {
      const result = await api.listStudents();
      return {
        items: (result?.items || []).map((item: any) => ({
          id: String(item.id || ''),
          car_number: String(item.car_number || ''),
          phone: String(item.phone || ''),
          total_km: String(item.total_km || '0.0'),
        })),
      };
    },
    enabled: isAdmin,
  });
}

export function useInvalidateStudents() {
  const queryClient = useQueryClient();
  
  return () => {
    queryClient.invalidateQueries({queryKey: ['students']});
  };
}

