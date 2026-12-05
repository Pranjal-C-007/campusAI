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

  const login = async (email, password) => {
    const res = await authService.login({ email, password });
    localStorage.setItem('campuspilot_token', res.access_token);
    setToken(res.access_token);
    
    // Fetch full user profile
    const profile = await authService.getMe();
    setUser(profile);
    localStorage.setItem('campuspilot_user', JSON.stringify(profile));
    return profile;
  };

  const register = async (formData) => {
    const res = await authService.register(formData);
    localStorage.setItem('campuspilot_token', res.access_token);
    setToken(res.access_token);

    const profile = await authService.getMe();
    setUser(profile);
    localStorage.setItem('campuspilot_user', JSON.stringify(profile));
    return profile;
  };

  const logout = async () => {
    await authService.logout();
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
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser }}>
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
