import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/campusService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('campuspilot_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('campuspilot_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifyAuth = async () => {
      const storedToken = localStorage.getItem('campuspilot_token');
      if (storedToken) {
        try {
          const profile = await authService.getMe();
          setUser(profile);
          localStorage.setItem('campuspilot_user', JSON.stringify(profile));
        } catch (err) {
          console.error("Auth validation failed:", err);
          localStorage.removeItem('campuspilot_token');
          localStorage.removeItem('campuspilot_user');
          setUser(null);
          setToken(null);
        }
      }
      setLoading(false);
    };

    verifyAuth();
  }, []);

  const _saveSession = async (res) => {
    localStorage.setItem('campuspilot_token', res.access_token);
    if (res.refresh_token) {
      localStorage.setItem('campuspilot_refresh_token', res.refresh_token);
    }
    setToken(res.access_token);
    const profile = await authService.getMe();
    setUser(profile);
    localStorage.setItem('campuspilot_user', JSON.stringify(profile));
    return profile;
  };

  const login = async (email, password) => {
    const res = await authService.login({ email, password });
    return _saveSession(res);
  };

  const register = async (formData) => {
    const res = await authService.register(formData);
    return _saveSession(res);
  };

  const loginWithGoogle = async (idToken) => {
    const { data } = await (await import('../services/api')).default.post('/auth/google', { id_token: idToken });
    return _saveSession(data);
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem('campuspilot_refresh_token');
    try {
      await (await import('../services/api')).default.post('/auth/logout', { refresh_token: refreshToken });
    } catch {
      // ignore network errors on logout
    }
    localStorage.removeItem('campuspilot_token');
    localStorage.removeItem('campuspilot_refresh_token');
    localStorage.removeItem('campuspilot_user');
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const profile = await authService.getMe();
      setUser(profile);
      localStorage.setItem('campuspilot_user', JSON.stringify(profile));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, loginWithGoogle, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
