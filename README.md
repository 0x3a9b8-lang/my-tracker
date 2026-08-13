# My Tracker

Expo / React Native app for recording GPS routes: live map, pause/resume, batched point upload, and guards so a route is not left hanging if the app is backgrounded or killed.

Stack: **Expo 52**, **React Native 0.76**, expo-router, expo-location, react-native-maps, TanStack Query, TypeScript. Uses an Expo **development build** (not Expo Go) because of native maps/location modules.

## Recording

1. Start a route from the list — GPS permission, then a route is created on the backend.
2. Points are sampled about every 10 seconds or 10 meters, buffered, and flushed in batches.
3. Pause stops GPS (heartbeat keeps the route alive); resume continues the timer.
4. Stop uploads remaining points and marks the route complete.

Frontend guards: stuck-recording check on open, auto-stop after a long pause, confirm before leaving the screen, stop-and-save on logout.

Backend guards (priority order): stationary vehicle, long pause, missing points while moving, maximum route age. Details live in the recording screen / `useRecorder` code.

## Run

Requires Node 20+, Yarn, and a dev client (`npx expo prebuild` then `npx expo run:ios` / `run:android` once).

```bash
cp .env.example .env   # if present; otherwise create .env
yarn install
yarn dev               # local proxy + Expo (needed for iOS simulator networking)
```

Then press `i` / `a` in the Expo terminal.

`.env` keys (not committed):

- `EXPO_PUBLIC_GS_ENDPOINT` / `TARGET_GS_ENDPOINT` — backend
- `GOOGLE_MAPS_ANDROID_KEY` / `GOOGLE_MAPS_IOS_KEY`

## Layout

```
src/app/         expo-router (auth + authenticated routes)
src/api/         API client
src/hooks/       including route recorder
src/components/
```
