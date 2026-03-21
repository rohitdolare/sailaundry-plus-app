/**
 * @format
 */

import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';

messaging().setBackgroundMessageHandler(async () => {
  // Keep handler registered so notifications are delivered while app is backgrounded.
});

AppRegistry.registerComponent(appName, () => App);
