import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('titans_user') || sessionStorage.getItem('titans_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((token, userData, rememberMe = true) => {
    localStorage.removeItem('titans_token');
    localStorage.removeItem('titans_user');
    sessionStorage.removeItem('titans_token');
    sessionStorage.removeItem('titans_user');

    const store = rememberMe ? localStorage : sessionStorage;
    store.setItem('titans_token', token);
    store.setItem('titans_user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('titans_token');
    localStorage.removeItem('titans_user');
    sessionStorage.removeItem('titans_token');
    sessionStorage.removeItem('titans_user');
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('titans_token') || sessionStorage.getItem('titans_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      const remember = Boolean(localStorage.getItem('titans_token'));
      const store = remember ? localStorage : sessionStorage;
      store.setItem('titans_user', JSON.stringify(data.user));
      setUser(data.user);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password, rememberMe = false) => {
    const { data } = await api.post('/auth/login', {
      email,
      password,
      remember_me: rememberMe,
    });
    persistSession(data.token, data.user, rememberMe);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    persistSession(data.token, data.user, true);
    return data.user;
  };

  const logout = () => {
    clearSession();
  };

  const updateUserState = (updatedUser) => {
    const remember = Boolean(localStorage.getItem('titans_token'));
    const store = remember ? localStorage : sessionStorage;
    store.setItem('titans_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
        updateUserState,
      }}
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
