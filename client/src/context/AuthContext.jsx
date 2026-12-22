import { createContext, useContext, useEffect, useState } from 'react';
import * as api from '../api';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState(null);
  const [loading, setLoading] = useState(Boolean(api.getToken()));

  function logout() {
    api.setToken(null);
    setUser(null);
    setAuthError(null);
  }

  useEffect(() => {
    api.setSessionExpiredHandler(logout);
    if (!api.getToken()) return;
    api
      .getMe()
      .then((data) => setUser(data.user))
      .catch((err) => {
        if (err.status !== 401) {
          setAuthError(err.message || 'Could not verify your session. Please try again.');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  function start({ user, token }) {
    api.setToken(token);
    setUser(user);
    setAuthError(null);
  }

  const value = {
    user,
    authError,
    loading,
    logout,
    login: async (details) => start(await api.login(details)),
    register: async (details) => start(await api.register(details)),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
