'use client';

import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === 'color-scheme') cb();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

function notify() {
  listeners.forEach((cb) => cb());
}

export function useRtkQueryPreference(): [boolean, (next: boolean) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      const rtkCookie = document.cookie
        .split('; ')
        .find((row) => row.startsWith('useRtkQuery='));
      if (!rtkCookie) return true;
      return rtkCookie.split('=')[1] === 'true';
    },
    () => true
  );

  const setValue = (next: boolean) => {
    document.cookie = `useRtkQuery=${next}; path=/; max-age=31536000`;
    notify();
  };

  return [value, setValue];
}

export type ThemePreference = 'system' | 'light' | 'dark';

export function useThemePreference(): [ThemePreference, (next: ThemePreference) => void] {
  const pref = useSyncExternalStore<ThemePreference>(
    subscribe,
    () => {
      try {
        const saved = localStorage.getItem('color-scheme');
        return saved === 'light' || saved === 'dark' ? saved : 'system';
      } catch {
        return 'system';
      }
    },
    () => 'system'
  );

  const setPref = (next: ThemePreference) => {
    try {
      if (next === 'system') {
        localStorage.removeItem('color-scheme');
      } else {
        localStorage.setItem('color-scheme', next);
      }
    } catch {
      // ignore blocked storage
    }
    notify();
  };

  return [pref, setPref];
}
