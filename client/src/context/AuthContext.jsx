import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = async () => {
    try {
      const data = await api.get('/auth/me');
      setUser(data.user);
      setOrganization(data.organization);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  const login = async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    localStorage.setItem('humax_token', data.token);
    setUser(data.user);
    await loadSession();
    return data.user;
  };

  const demoLogin = async (role) => {
    const data = await api.post('/auth/demo-login', { role });
    localStorage.setItem('humax_token', data.token);
    setUser(data.user);
    await loadSession();
    return data.user;
  };

  const logout = async () => {
    await api.post('/auth/logout', {}).catch(() => {});
    localStorage.removeItem('humax_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, organization, loading, login, demoLogin, logout, refreshSession: loadSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
