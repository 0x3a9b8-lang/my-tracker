import 'dotenv/config';
// console.log('ANDROID_MAPS_KEY =', (process.env.GOOGLE_MAPS_ANDROID_KEY || '').slice(0,8), '...');
export default ({ config }) => {
  const version = process.env.APP_VERSION ?? '1.0.0';
  const buildNumber = process.env.BUILD_NUMBER ?? '1';

  return {
    ...config,
    name: 'My-tracker',
    slug: 'my-tracker',
    owner: 'andriyperets24',
    extra: {
      ...(config.extra ?? {}),
      eas: { projectId: '83bbea72-781f-45d0-9674-159e400b285c' },
    },
    version,
    scheme: 'mytracker',
    orientation: 'portrait',
    userInterfaceStyle: 'automatic',
    newArchEnabled: false,

    ios: {
      ...(config.ios ?? {}),
      bundleIdentifier: 'com.mytracker.app',
      buildNumber,
      config: { googleMapsApiKey: process.env.GOOGLE_MAPS_IOS_KEY },
      infoPlist: {
        ...(config.ios?.infoPlist ?? {}),
        ITSAppUsesNonExemptEncryption: false,
        LSApplicationQueriesSchemes: ['comgooglemaps'],
        NSLocationWhenInUseUsageDescription: 'We use your location seen on map',
        NSLocationAlwaysAndWhenInUseUsageDescription:
          'We use your location to continue tracking in background',
        UIBackgroundModes: ['location'],
        GMSApiKey: process.env.GOOGLE_MAPS_IOS_KEY,
        NSAppTransportSecurity: {
          "NSAllowsArbitraryLoads": false,
          "NSExceptionDomains": {
            "localhost": {
              "NSExceptionAllowsInsecureHTTPLoads": true,
              "NSIncludesSubdomains": true
            },
            "127.0.0.1": {
              "NSExceptionAllowsInsecureHTTPLoads": true,
              "NSIncludesSubdomains": true
            },
            "gs-proxy.perec-apa29.workers.dev": {
              "NSIncludesSubdomains": true,
              "NSTemporaryExceptionAllowsInsecureHTTPLoads": false,
              "NSTemporaryExceptionMinimumTLSVersion": "TLSv1.2"
            },
            "workers.dev": {
              "NSIncludesSubdomains": true,
              "NSTemporaryExceptionAllowsInsecureHTTPLoads": false,
              "NSTemporaryExceptionMinimumTLSVersion": "TLSv1.2"
            },
            "script.google.com": {
              "NSIncludesSubdomains": true,
              "NSTemporaryExceptionMinimumTLSVersion": "TLSv1.2",
              "NSExceptionRequiresForwardSecrecy": false,
              "NSExceptionAllowsInsecureHTTPLoads": false
            },
            "googleusercontent.com": {
              "NSIncludesSubdomains": true,
              "NSTemporaryExceptionMinimumTLSVersion": "TLSv1.2",
              "NSExceptionRequiresForwardSecrecy": false
            }
          }
        }
      },
    },

    android: {
      ...(config.android ?? {}),
      package: 'com.mytracker.app',
      config: { googleMaps: { apiKey: process.env.GOOGLE_MAPS_ANDROID_KEY } },
      permissions: ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION'],
    },

    plugins: ['expo-router', 'expo-dev-client'],

    experiments: { typedRoutes: true },
  };
};