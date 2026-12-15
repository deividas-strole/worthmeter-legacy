import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { CompanyIdentity } from '../api/companies.ts';
import { readRecent, recordRecent } from './history.ts';

export type AppearanceMode = 'system' | 'light' | 'dark';
const key = 'worthmeter.preferences.v1';
type StoredPreferences = { appearance: AppearanceMode; recent: CompanyIdentity[] };
const defaults: StoredPreferences = { appearance: 'system', recent: [] };
type Preferences = StoredPreferences & {
  setAppearance: (appearance: AppearanceMode) => void;
  addRecent: (identity: CompanyIdentity) => void;
  clearRecent: () => void;
  storageError: boolean;
};
const Context = createContext<Preferences | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const addRecent = useCallback((identity: CompanyIdentity) => {
    setValue(current => ({ ...current, recent: recordRecent(current.recent, identity) }));
  }, []);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key).then(raw => {
      if (!active || raw === null) return;
      const parsed = JSON.parse(raw);
      const mode = parsed?.appearance;
      setValue({ appearance: mode === 'light' || mode === 'dark' ? mode : 'system', recent: readRecent(parsed?.recent) });
    }).catch(() => { if (active) setStorageError(true); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => setStorageError(true));
  }, [ready, value]);

  if (!ready) return null;
  return (
    <Context.Provider value={{
      ...value, storageError,
      setAppearance: appearance => setValue(current => ({ ...current, appearance })),
      addRecent,
      clearRecent: () => setValue(current => ({ ...current, recent: [] })),
    }}>
      {children}
    </Context.Provider>
  );
}

export function usePreferences() {
  const value = useContext(Context);
  if (!value) throw new Error('PreferencesProvider is required.');
  return value;
}
