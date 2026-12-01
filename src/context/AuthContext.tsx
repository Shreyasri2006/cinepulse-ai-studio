import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthUser } from '../types';
import { ApiService } from '../services/api';

interface AuthContextType {
  user: AuthUser | null;
  authLoading: boolean;
  isStaticMode: boolean;
  googleClientId: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isStaticMode, setIsStaticMode] = useState(false);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);

  useEffect(() => {
    const checkSession = async () => {
      try {
        setAuthLoading(true);
        const cfg = await ApiService.getAuthConfig();
        setGoogleClientId(cfg.googleClientId);

        const result = await ApiService.getMe();
        if (result.staticMode) {
          setIsStaticMode(true);
          setUser({
            id: 'static-demo',
            email: 'demo@cinepulse.studio',
            name: 'Guest Creator (Static Demo)',
            authProvider: 'demo',
            createdAt: new Date().toISOString()
          });
        } else {
          setIsStaticMode(false);
          setUser(result.user);
        }
      } catch {
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    };
    checkSession();
  }, []);

  const login = async (email: string, password: string) => {
    const data = await ApiService.login(email, password);
    setUser(data.user);
  };

  const register = async (name: string, email: string, password: string) => {
    const data = await ApiService.register(name, email, password);
    setUser(data.user);
  };

  const logout = async () => {
    await ApiService.logout();
    if (!isStaticMode) {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isStaticMode,
        googleClientId,
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
