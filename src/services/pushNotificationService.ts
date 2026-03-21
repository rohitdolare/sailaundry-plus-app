import { PermissionsAndroid, Platform } from 'react-native';
import messaging, { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import { registerPushToken } from './notificationService';

export type PushHandlers = {
  onForegroundMessage?: (message: FirebaseMessagingTypes.RemoteMessage) => void;
  onNotificationOpened?: (message: FirebaseMessagingTypes.RemoteMessage) => void;
};

async function requestAndroidNotificationPermission() {
  if (Platform.OS !== 'android' || Platform.Version < 33) return true;
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

export async function setupPushForCustomer(accessToken: string) {
  const hasAndroidPermission = await requestAndroidNotificationPermission();
  if (!hasAndroidPermission) return { token: null };

  await messaging().registerDeviceForRemoteMessages();
  const authStatus = await messaging().requestPermission();
  const enabled =
    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
    authStatus === messaging.AuthorizationStatus.PROVISIONAL;

  if (!enabled) return { token: null };

  const token = await messaging().getToken();
  if (token) {
    await registerPushToken(
      {
        pushToken: token,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
      },
      accessToken,
    );
  }

  return { token: token || null };
}

export function bindPushHandlers(accessToken: string, handlers: PushHandlers) {
  const unsubscribeForeground = messaging().onMessage(async remoteMessage => {
    handlers.onForegroundMessage?.(remoteMessage);
  });

  const unsubscribeOpened = messaging().onNotificationOpenedApp(remoteMessage => {
    handlers.onNotificationOpened?.(remoteMessage);
  });

  const unsubscribeRefresh = messaging().onTokenRefresh(async token => {
    await registerPushToken(
      {
        pushToken: token,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
      },
      accessToken,
    );
  });

  return () => {
    unsubscribeForeground();
    unsubscribeOpened();
    unsubscribeRefresh();
  };
}

export async function getInitialPushNotification() {
  return messaging().getInitialNotification();
}
