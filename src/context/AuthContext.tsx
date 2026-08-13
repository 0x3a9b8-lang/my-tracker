import * as SecureStore from 'expo-secure-store';
import {createContext, useContext, useEffect, useMemo, useState} from 'react';
import {api} from '@api/api';

type User = { id: string; role: 'student' | 'admin'; name: string; phone: string; email?: string } | null;

type Ctx = {
  user: User; loading: boolean;
  login: (login: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthCtx = createContext<Ctx>(null as any);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({children}: { children: any }) {
  const [user, setUser] = useState<User>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const raw = await SecureStore.getItemAsync('session');
      if (!raw) {
        setLoading(false);
        return;
      }

      try {
        const s = JSON.parse(raw);

        if (s.expiresAt && Date.now() > s.expiresAt) {
          await SecureStore.deleteItemAsync('session');
          setUser(null);
          setLoading(false);
          return;
        }

        setUser(s.user);

        await api.listStudents();

        // Check for stuck recordings on app start (only for students)
        if (s.user?.role === 'student' && s.user?.id) {
          try {
            const routes = await api.listRoutes(s.user.id);
            const activeRoute = routes?.items?.find((r: any) => !r.stopped_at);
            if (activeRoute) {
              // Found an active route - stop it as it's likely stuck from previous session
              await api.stopRoute(activeRoute.id, Number(activeRoute.distance_m || 0));
            }
          } catch (e) {
            // Ignore errors during stuck route check - not critical
          }
        }

      } catch (e) {
        await SecureStore.deleteItemAsync('session');
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);


  const login = async (loginStr: string, password: string) => {
    const res = await api.login(loginStr.trim(), password);
    setUser(res.user);
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
    await SecureStore.setItemAsync('session', JSON.stringify({ ...res, expiresAt }));
  };

  const logout = async () => {
    setUser(null);
    await SecureStore.deleteItemAsync('session');
  };

  const value = useMemo(() => ({user, loading, login, logout}), [user, loading]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}