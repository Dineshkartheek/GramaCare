import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import api from '../lib/api';
import i18n from '../i18n';

const AuthContext = createContext(null);

function readStoredSession() {
  try {
    const token = localStorage.getItem('gramacare.token');
    const rawUser = localStorage.getItem('gramacare.user');
    return token && rawUser ? { token, user: JSON.parse(rawUser) } : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession);

  const persist = useCallback((data) => {
    localStorage.setItem('gramacare.token', data.token);
    localStorage.setItem('gramacare.user', JSON.stringify(data.user));
    setSession(data);
    // Adopt the server-side language preference when the user logs in.
    if (data.user.language && data.user.language !== i18n.language) {
      i18n.changeLanguage(data.user.language);
    }
  }, []);

  const login = useCallback(
    async (identifier, password) => {
      const { data } = await api.post('/auth/login', { identifier, password });
      persist(data.data);
      return data.data.user;
    },
    [persist],
  );

  const register = useCallback(
    async (payload) => {
      const { data } = await api.post('/auth/register', payload);
      persist(data.data);
      return data.data.user;
    },
    [persist],
  );

  const logout = useCallback(() => {
    localStorage.removeItem('gramacare.token');
    localStorage.removeItem('gramacare.user');
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({ user: session?.user || null, token: session?.token || null, login, register, logout }),
    [session, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
