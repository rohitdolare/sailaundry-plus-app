import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RegisterScreen from './src/screens/RegisterScreen';
import LoginScreen from './src/screens/LoginScreen';
import BranchAdminShell from './src/screens/BranchAdminShell';
import type { BranchAdminTabId } from './src/screens/branchAdminTabs';
import CustomerShell from './src/screens/CustomerShell';
import AdminShell from './src/screens/AdminShell';
import BranchDetailScreen from './src/screens/BranchDetailScreen';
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
  type AuthScreen = 'login' | 'register';
  const [authScreen, setAuthScreen] = useState<AuthScreen>('login');
  const [adminTab, setAdminTab] = useState<AdminTabId>('dashboard');
  const [branchAdminTab, setBranchAdminTab] = useState<BranchAdminTabId>('home');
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
          setAdminTab('dashboard');
          setBranchAdminTab('home');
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
    setAdminTab('dashboard');
    setBranchAdminTab('home');
    setSelectedBranch(null);
    setAuthScreen('login');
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
              setAuthScreen('login');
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
              setBranchAdminTab('home');
              setAuthScreen('login');
            }}
          />
        ) : (
          <CustomerShell
            user={user}
            onLogout={() => {
              clearSession();
              setUser(null);
              setAccessToken(null);
              setAuthScreen('login');
            }}
            accessToken={accessToken}
          />
        )
      ) : authScreen === 'register' ? (
        <RegisterScreen
          onBackToLanding={() => setAuthScreen('login')}
          onSuccess={nextUser => {
            setUser(nextUser);
            setAuthScreen('login');
          }}
          onLoginPress={() => setAuthScreen('login')}
        />
      ) : (
        <LoginScreen
          onSuccess={handleAuthSuccess}
          onRegisterPress={() => setAuthScreen('register')}
        />
      )}
    </SafeAreaProvider>
  );
}
