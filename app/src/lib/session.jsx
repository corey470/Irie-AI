import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, post } from './api.js';

const SessionContext = createContext({ user: null, ready: false, refresh: async () => {}, setUser: () => {} });

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const { user: u } = await api('/api/session');
      setUser(u);
    } catch {
      setUser(null);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ user, ready, refresh, setUser }), [user, ready, refresh]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);

export async function logout() {
  await post('/api/auth/logout', {});
  window.location.href = '/';
}
