import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('cleancity_token'));
  const [loading, setLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    const storedToken = localStorage.getItem('cleancity_token');
    if (!storedToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setToken(storedToken);
    } catch {
      localStorage.removeItem('cleancity_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const setSession = (newToken, userObj) => {
    if (newToken) {
      localStorage.setItem('cleancity_token', newToken);
      setToken(newToken);
    }
    setUser(userObj);
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    setSession(data.token, data.user);
    return data.user;
  };

  const loginCitizen = async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    setSession(data.token, data.user);
    return data.user;
  };

  const loginWorker = async (payload) => {
    const { data } = await api.post('/auth/worker-login', payload);
    setSession(data.token, data.user);
    return data.user;
  };

  const loginAdmin = async (payload) => {
    const { data } = await api.post('/auth/admin-login', payload);
    setSession(data.token, data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('cleancity_token');
    setToken(null);
    setUser(null);
  };

  const refreshProfile = async () => {
    const { data } = await api.get('/auth/me');
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        register,
        loginCitizen,
        loginWorker,
        loginAdmin,
        logout,
        refreshProfile,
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
