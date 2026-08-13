import { Platform } from 'react-native';

const envBase = process.env.EXPO_PUBLIC_GS_ENDPOINT as string;
// @ts-ignore - __DEV__ is a global in React Native/Expo
const isDev = (typeof __DEV__ !== 'undefined' ? __DEV__ : false) || process.env.NODE_ENV === 'development';
const isLocalhost = envBase?.includes('localhost') || envBase?.includes('127.0.0.1');
const isProductionUrl = envBase?.includes('workers.dev') || envBase?.includes('script.google.com');
const isAndroid = Platform.OS === 'android';

let baseUrl: string;
let wasAutoSwitched = false;

if (!envBase) {
  baseUrl = isDev ? 'http://localhost:8787' : '';
} else if (isAndroid) {
  baseUrl = envBase;
} else if (isDev && isProductionUrl && !isLocalhost) {
  baseUrl = 'http://localhost:8787';
  wasAutoSwitched = true;
} else {
  baseUrl = envBase;
}

export const BASE: string = baseUrl;

if (!BASE) {
  // console.warn('[API] ⚠️ EXPO_PUBLIC_GS_ENDPOINT is not set. Add it to .env');
} else {
  if (wasAutoSwitched) {
    // console.log(`[API] Base URL: ${BASE} (auto-switched from production in dev mode for iOS)`);
  } else {
    // console.log(`[API] Base URL: ${BASE} (Platform: ${Platform.OS}, Dev: ${isDev})`);
  }
  
  if (BASE.includes('localhost') || BASE.includes('127.0.0.1')) {
    // console.log('[API] 💡 Local proxy required: yarn proxy or yarn dev');
  }
}

function getHeaders(method: 'GET' | 'POST'): Record<string, string> {
  const headers: Record<string, string> = method === 'POST' 
    ? { 'Content-Type': 'application/json' }
    : {};
  
  headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
  headers['Pragma'] = 'no-cache';
  headers['Expires'] = '0';
  
  return headers;
}

export function buildUrl(path: string, params?: Record<string, any>) {
  const url = new URL(String(BASE));
  url.searchParams.set('path', path);
  
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value != null) url.searchParams.set(key, String(value));
    }
  }
  
  return url.toString();
}

const parseJsonResponse = async (res: Response) => {
  const text = await res.text();
  let data: any = null;

  try {
    data = JSON.parse(text);
  } catch {
    // const isHtml = text.trim().startsWith('<');
    // console.log(
    //   isHtml
    //     ? 'Server returned HTML instead of JSON. Answer: ' + text.slice(0, 200)
    //     : 'Invalid JSON from server: ' + text.slice(0, 200)
    // );
  }

  if (!res.ok || data?.error) {
    // console.error(`[API] Response error → status: ${res.status}, error:`, data?.error || `Request failed (${res.status})`);
  }

  return data;
};

const GET = async (path: string, params?: Record<string, any>, retries = 2): Promise<any> => {
  const url = buildUrl(path, { ...params, _ts: Date.now() });
  // const attempt = 3 - retries;
  // console.log(`[API] GET ${path} (attempt ${attempt}/3) → ${url}`);
  
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);

  try {
    const res = await fetch(url, { 
      method: 'GET', 
      headers: getHeaders('GET'),
      signal: ctrl.signal,
      cache: 'no-store'
    });
    
    // console.log(`[API] GET ${path} → status: ${res.status} ${res.statusText}`);
    const result = await parseJsonResponse(res);
    
    if (res.ok && !result?.error) {
      // console.log(`[API] GET ${path} → success`);
    }
    
    return result;
  } catch (error: unknown) {
    const err = error as Error;
    const errorType = err.name || 'UnknownError';
    const errorMessage = err.message || String(error);
    
    // console.error(`[API] GET ${path} → error [${errorType}]:`, errorMessage);
    
    if (errorType === 'AbortError') {
      // console.error(`[API] GET ${path} → timeout after 30s`);
      // console.error(`[API] GET ${path} → server may not be responding or slow connection`);
    } else if (errorMessage.includes('Network request failed') || errorMessage.includes('Failed to fetch')) {
      // console.error(`[API] GET ${path} → network error - connection problem`);
      
      if (BASE.includes('localhost') || BASE.includes('127.0.0.1')) {
        // console.error(`[API] GET ${path} → ❌ Local proxy unavailable!`);
        // console.error(`[API] GET ${path} → SOLUTION: start proxy server`);
        // console.error(`[API] GET ${path} → 1. In separate terminal: yarn proxy`);
        // console.error(`[API] GET ${path} → 2. Or use: yarn dev (will start proxy automatically)`);
        // console.error(`[API] GET ${path} → Check availability: ${BASE}`);
      } else if (BASE.includes('workers.dev')) {
        // console.error(`[API] GET ${path} → check internet connection on Mac`);
        // console.error(`[API] GET ${path} → iOS simulator uses Mac network - ensure WiFi is enabled`);
        // console.error(`[API] GET ${path} → for dev mode, use: http://localhost:8787`);
      } else {
        // console.error(`[API] GET ${path} → check internet connection and server availability`);
      }
    }
    
    if (retries > 0 && errorType !== 'AbortError') {
      // console.log(`[API] GET ${path} → retrying in 1s... (${retries} retries left)`);
      await new Promise(resolve => setTimeout(resolve, 1000));
      return GET(path, params, retries - 1);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

const POST = async (path: string, body?: Record<string, any>, retries = 2): Promise<any> => {
  // const attempt = 3 - retries;
  // console.log(`[API] POST ${path} (attempt ${attempt}/3) → ${BASE}`);
  if (body && path !== 'auth/login') {
    // console.log(`[API] POST ${path} → body: ${bodyStr}...`);
  }
  
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);

  try {
    const requestBody = JSON.stringify({ path, ...body });
    // console.log(`[API] POST ${path} → Request URL: ${BASE}`);
    // console.log(`[API] POST ${path} → Request body: ${requestBody.substring(0, 200)}...`);
    
    const res = await fetch(String(BASE), {
      method: 'POST',
      headers: getHeaders('POST'),
      body: requestBody,
      signal: ctrl.signal,
      cache: 'no-store'
    });
    
    // console.log(`[API] POST ${path} → Response status: ${res.status} ${res.statusText}`);

    // console.log(`[API] POST ${path} → status: ${res.status} ${res.statusText}`);
    const parsed = await parseJsonResponse(res);

    if (!parsed && [405, 302, 303].includes(res.status)) {
      // console.log(`[API] POST ${path} → fallback to GET (status ${res.status})`);
      const url = buildUrl(path, body);
      const retry = await fetch(url, { 
        method: 'GET', 
        headers: getHeaders('GET'),
        cache: 'no-store'
      });
      return parseJsonResponse(retry);
    }

    if (res.ok && !parsed?.error) {
      // console.log(`[API] POST ${path} → success`);
    }

    return parsed;
  } catch (error: unknown) {
    const err = error as Error;
    const errorType = err.name || 'UnknownError';
    const errorMessage = err.message || String(error);
    
    // console.error(`[API] POST ${path} → error [${errorType}]:`, errorMessage);
    // console.error(`[API] POST ${path} → error stack:`, err.stack);
    
    if (errorType === 'AbortError') {
      // console.error(`[API] POST ${path} → timeout after 30s`);
      // console.error(`[API] POST ${path} → server may not be responding or slow connection`);
    } else if (errorMessage.includes('Network request failed') || errorMessage.includes('Failed to fetch')) {
      // console.error(`[API] POST ${path} → network error - connection problem`);
      
      if (BASE.includes('localhost') || BASE.includes('127.0.0.1')) {
        // console.error(`[API] POST ${path} → ❌ Local proxy unavailable!`);
        // console.error(`[API] POST ${path} → SOLUTION: start proxy server`);
        // console.error(`[API] POST ${path} → 1. In separate terminal: yarn proxy`);
        // console.error(`[API] POST ${path} → 2. Or use: yarn dev (will start proxy automatically)`);
        // console.error(`[API] POST ${path} → Check availability: ${BASE}`);
      } else if (BASE.includes('workers.dev')) {
        // console.error(`[API] POST ${path} → check internet connection on Mac`);
        // console.error(`[API] POST ${path} → iOS simulator uses Mac network - ensure WiFi is enabled`);
        // console.error(`[API] POST ${path} → for dev mode, use: http://localhost:8787`);
      } else {
        // console.error(`[API] POST ${path} → check internet connection and server availability`);
      }
    }
    
    if (retries > 0 && errorType !== 'AbortError') {
      // console.log(`[API] POST ${path} → retrying in 1s... (${retries} retries left)`);
      await new Promise(resolve => setTimeout(resolve, 1000));
      return POST(path, body, retries - 1);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
};

const login = async (phone: string, car_number: string) => {
  // console.log(`[API] login → phone: ${phone}, car_number: ${car_number}`);
  let result;
  try {
    result = await POST('auth/login', { phone, car_number });
  } catch (error: unknown) {
    const err = error as Error;
    const errorMessage = err.message || String(error);
    // console.error(`[API] login → error:`, errorMessage);
    
    if (errorMessage.includes('Network request failed') || errorMessage.includes('Failed to fetch')) {
      if (BASE.includes('localhost') || BASE.includes('127.0.0.1')) {
        // console.error(`[API] login → ❌ Failed to connect to local proxy: ${BASE}`);
        // console.error(`[API] login → SOLUTION:`);
        // console.error(`[API] login → 1. Open new terminal and run: yarn proxy`);
        // console.error(`[API] login → 2. Or use: yarn dev (will start proxy automatically)`);
        // console.error(`[API] login → 3. Ensure proxy is listening on port 8787`);
        // console.error(`[API] login → 4. Check proxy server logs for errors`);
      } else {
        // console.error(`[API] login → failed to connect to ${BASE}`);
        // console.error(`[API] login → check internet connection`);
      }
    }
    
    throw error;
  }
  
  if (!result?.ok) {
    const errorMessage = result?.error || 'Login failed';
    // console.error(`[API] login → failed:`, errorMessage);
    throw new Error(errorMessage);
  }
  
  // console.log(`[API] login → success for phone: ${phone}`);
  return result;
};

const listUsers = async () => {
  return await GET('users/list');
};

const createUser = async (payload: { phone: string; car_number: string }) => {
  return POST('users/create', payload);
};

const listStudents = async () => {
  const res = await listUsers();
  const items = (res?.items || [])
    .filter((it: any) => String(it.role) === 'student')
    .map((it: any) => ({
      id: String(it.id || ''),
      phone: String(it.phone || ''),
      car_number: String(it.car_number || ''),
      role: 'student',
      total_distance_m: Number(it.total_distance_m || 0),
      total_km: String(it.total_km || '0.00'),
    }));
  return { items };
};

const createStudent = async (car_number: string, phone: string) => {
  const payload = { car_number: car_number.trim().toUpperCase(), phone: phone.replace(/\D/g, '') };
  return createUser(payload);
};

const listRoutes = async (studentId?: string, limit?: number, offset?: number) => {
  const params: Record<string, any> = {};
  if (studentId) params.studentId = studentId;
  if (limit && isFinite(limit) && limit > 0) params.limit = limit;
  if (offset && isFinite(offset) && offset >= 0) params.offset = offset;
  return await GET('routes/list', Object.keys(params).length > 0 ? params : undefined);
};

const startRoute = async (studentId: string) => {
  return POST('routes/start', { studentId });
};

const appendPoints = async (routeId: string, points: Array<{ ts?: string; lat: number; lng: number; speed?: number | null; accuracy?: number | null; heading?: number | null }>) => {
  return POST('routes/point', { routeId, points });
};

const stopRoute = async (routeId: string, distanceMeters?: number) => {
  const payload: Record<string, any> = { routeId };
  if (distanceMeters != null && isFinite(distanceMeters)) {
    payload.distance_m = distanceMeters;
  }
  return POST('routes/stop', payload);
};

const changeAdminPassword = async (oldPassword: string, newPassword: string) => {
  return POST('auth/changeAdminPassword', { oldPassword, newPassword });
};

const getRoute = async (routeId: string, limit?: number) => {
  const res = await POST('routes/get', { routeId, limit });
  if (res?.error) throw new Error(res.error);
  return res?.route || res;
};

const getRouteMeta = async (routeId: string) => {
  return getRoute(routeId, 0);
};

export const api = {
  login,
  listStudents,
  createStudent,
  listRoutes,
  startRoute,
  appendPoints,
  stopRoute,
  changeAdminPassword,
  getRoute,
  getRouteMeta,
};