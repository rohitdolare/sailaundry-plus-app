import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RegisterScreen from './src/screens/RegisterScreen';
import LoginScreen from './src/screens/LoginScreen';
import AuthLandingScreen from './src/screens/AuthLandingScreen';
import BranchAdminLoginScreen from './src/screens/BranchAdminLoginScreen';
import BranchAdminShell from './src/screens/BranchAdminShell';
import type { BranchAdminTabId } from './src/screens/branchAdminTabs';
import HomeScreen from './src/screens/HomeScreen';
import AdminShell from './src/screens/AdminShell';
import BranchDetailScreen from './src/screens/BranchDetailScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import type { AdminTabId } from './src/screens/AdminDashboardScreen';
import { LoginResponse, RegisteredUser } from './src/services/customerService';
import { Branch } from './src/services/branchService';

const SESSION_STORAGE_KEY = '@sailaundry_plus/session';
const hasAsyncStorageNative = Boolean((NativeModules as { RNCAsyncStorage?: unknown }).RNCAsyncStorage);

function normalizeRole(role: string | undefined) {
  return (role || '').toUpperCase();
}

export default function App() {
  const [user, setUser] = useState<RegisteredUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  type AuthScreen = 'landing' | 'login' | 'register' | 'branchAdminLogin';
  const [authScreen, setAuthScreen] = useState<AuthScreen>('landing');
  /** Customer: home vs profile. Admins use AdminShell + selectedBranch instead. */
  const [appScreen, setAppScreen] = useState<'home' | 'profile'>('home');
  const [adminTab, setAdminTab] = useState<AdminTabId>('dashboard');
  const [branchAdminTab, setBranchAdminTab] = useState<BranchAdminTabId>('orders');
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  useEffect(() => {
    const loadSession = async () => {
      if (!hasAsyncStorageNative) {
        setIsBootstrapping(false);
        return;
      }
      try {
        const raw = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as { user?: RegisteredUser; token?: string };
        if (parsed?.user && parsed?.token) {
          setUser(parsed.user);
          setAccessToken(parsed.token);
          setAppScreen('home');
          setAdminTab('dashboard');
          setBranchAdminTab('orders');
          setSelectedBranch(null);
        }
      } catch (error) {
        console.error('[App] Failed to restore session', error);
      } finally {
        setIsBootstrapping(false);
      }
    };

    loadSession();
  }, []);

  const persistSession = async (nextUser: RegisteredUser, token: string) => {
    if (!hasAsyncStorageNative) return;
    try {
      await AsyncStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ user: nextUser, token }),
      );
    } catch (error) {
      console.error('[App] Failed to persist session', error);
    }
  };

  const clearSession = async () => {
    if (!hasAsyncStorageNative) return;
    try {
      await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
    } catch (error) {
      console.error('[App] Failed to clear session', error);
    }
  };

  const handleAuthSuccess = (nextUser: RegisteredUser, session?: LoginResponse) => {
    const token = session?.token ?? null;
    setUser(nextUser);
    setAccessToken(token);
    if (token) {
      persistSession(nextUser, token);
    }
    setAppScreen('home');
    setAdminTab('dashboard');
    setBranchAdminTab('orders');
    setSelectedBranch(null);
    setAuthScreen('landing');
  };

  if (isBootstrapping) {
    return <SafeAreaProvider />;
  }

  return (
    <SafeAreaProvider>
      {user ? (
        normalizeRole(user.role) === 'ADMIN' && selectedBranch ? (
          <BranchDetailScreen
            branch={selectedBranch}
            accessToken={accessToken}
            onBack={() => {
              setSelectedBranch(null);
              setAdminTab('branches');
            }}
            onBranchUpdated={b => setSelectedBranch(b)}
          />
        ) : normalizeRole(user.role) === 'ADMIN' ? (
          <AdminShell
            user={user}
            accessToken={accessToken}
            activeTab={adminTab}
            onTabChange={setAdminTab}
            onBranchPress={b => setSelectedBranch(b)}
            onLogout={() => {
              clearSession();
              setUser(null);
              setAccessToken(null);
              setSelectedBranch(null);
              setAdminTab('dashboard');
              setAppScreen('home');
              setAuthScreen('landing');
            }}
          />
        ) : normalizeRole(user.role) === 'BRANCH_ADMIN' ? (
          <BranchAdminShell
            user={user}
            accessToken={accessToken}
            activeTab={branchAdminTab}
            onTabChange={setBranchAdminTab}
            onLogout={() => {
              clearSession();
              setUser(null);
              setAccessToken(null);
              setBranchAdminTab('orders');
              setAppScreen('home');
              setAuthScreen('landing');
            }}
          />
        ) : appScreen === 'home' ? (
          <HomeScreen user={user} onProfilePress={() => setAppScreen('profile')} />
        ) : (
          <ProfileScreen
            user={user}
            onBack={() => setAppScreen('home')}
            onLogout={() => {
              clearSession();
              setUser(null);
              setAccessToken(null);
              setAppScreen('home');
              setAuthScreen('landing');
            }}
          />
        )
      ) : authScreen === 'landing' ? (
        <AuthLandingScreen
          onCustomerSignIn={() => setAuthScreen('login')}
          onBranchAdminSignIn={() => setAuthScreen('branchAdminLogin')}
          onCreateAccount={() => setAuthScreen('register')}
        />
      ) : authScreen === 'register' ? (
        <RegisterScreen
          onBackToLanding={() => setAuthScreen('landing')}
          onSuccess={nextUser => {
            setUser(nextUser);
            setAppScreen('home');
            setAuthScreen('landing');
          }}
          onLoginPress={() => setAuthScreen('login')}
        />
      ) : authScreen === 'branchAdminLogin' ? (
        <BranchAdminLoginScreen
          onBack={() => setAuthScreen('landing')}
          onSuccess={handleAuthSuccess}
        />
      ) : (
        <LoginScreen
          onBack={() => setAuthScreen('landing')}
          onSuccess={handleAuthSuccess}
          onRegisterPress={() => setAuthScreen('register')}
        />
      )}
    </SafeAreaProvider>
  );
}
