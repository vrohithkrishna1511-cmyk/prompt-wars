import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, getToken, setToken } from '../lib/api';
import { reconnectSocket } from '../lib/socket';
import { signInWithGooglePopup, signOutFirebase } from '../lib/firebase';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  loginWithGoogle: (role?: 'student' | 'finder', department?: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: string;
    department?: string;
    campusId?: string;
  }) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/me');
      setUser(res.user);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(res.token);
    setUser(res.user);
    reconnectSocket();
    return res.user;
  };

  const loginWithGoogle = async (role?: 'student' | 'finder', department?: string) => {
    const { idToken } = await signInWithGooglePopup();
    const res = await apiRequest<{ token: string; user: User }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken, role, department }),
    });
    setToken(res.token);
    setUser(res.user);
    reconnectSocket();
    return res.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    role: string;
    department?: string;
    campusId?: string;
  }) => {
    const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setToken(res.token);
    setUser(res.user);
    reconnectSocket();
    return res.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    void signOutFirebase();
    reconnectSocket();
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, loginWithGoogle, register, logout, refreshUser, setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
