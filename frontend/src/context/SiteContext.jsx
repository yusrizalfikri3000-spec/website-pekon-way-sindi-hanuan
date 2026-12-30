import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../lib/api';

const SiteContext = createContext(null);

export function SiteProvider({ children }) {
  const [bootstrap, setBootstrap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshSite = useCallback(async () => {
    try {
      const data = await apiRequest('/api/public/bootstrap');
      setBootstrap(data);
      const s = data.settings || {};
      const root = document.documentElement;
      if (s.primary_color) root.style.setProperty('--pekon-primary', s.primary_color);
      if (s.secondary_color) root.style.setProperty('--pekon-secondary', s.secondary_color);
      if (s.accent_color) root.style.setProperty('--pekon-accent', s.accent_color);
      if (s.pekon_name) {
        document.title = `Website Resmi ${s.pekon_name}`;
      }
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSite();
  }, [refreshSite]);

  return (
    <SiteContext.Provider
      value={{
        bootstrap,
        settings: bootstrap?.settings || {},
        loading,
        error,
        refreshSite,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}
