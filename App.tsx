import React, { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RegisterScreen from './src/screens/RegisterScreen';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import { RegisteredUser } from './src/services/customerService';

export default function App() {
  const [user, setUser] = useState<RegisteredUser | null>(null);
  const [authScreen, setAuthScreen] = useState<'register' | 'login'>('login');
  const [appScreen, setAppScreen] = useState<'home' | 'profile'>('home');

  return (
    <SafeAreaProvider>
      {user ? (
        appScreen === 'home' ? (
          <HomeScreen user={user} onProfilePress={() => setAppScreen('profile')} />
        ) : (
          <ProfileScreen
            user={user}
            onBack={() => setAppScreen('home')}
            onLogout={() => {
              setUser(null);
              setAppScreen('home');
              setAuthScreen('login');
            }}
          />
        )
      ) : authScreen === 'register' ? (
        <RegisterScreen
          onSuccess={nextUser => {
            setUser(nextUser);
            setAppScreen('home');
          }}
          onLoginPress={() => setAuthScreen('login')}
        />
      ) : (
        <LoginScreen
          onSuccess={nextUser => {
            setUser(nextUser);
            setAppScreen('home');
          }}
          onRegisterPress={() => setAuthScreen('register')}
        />
      )}
    </SafeAreaProvider>
  );
}
