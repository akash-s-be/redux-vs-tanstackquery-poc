'use client';

import { useEffect } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { ThemePreference, useThemePreference } from '@/lib/clientPrefs';

function applyTheme(pref: ThemePreference) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const content = pref === 'system' ? 'light dark' : pref;
  if (meta) {
    meta.setAttribute('content', content);
  }
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolvedDark = pref === 'dark' || (pref === 'system' && systemDark);
  document.documentElement.classList.toggle('dark', resolvedDark);
}

export default function ThemeToggle() {
  const [pref, setPref] = useThemePreference();

  useEffect(() => {
    applyTheme(pref);
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = () => {
      if (pref === 'system') applyTheme('system');
    };
    media.addEventListener('change', onMediaChange);
    return () => media.removeEventListener('change', onMediaChange);
  }, [pref]);

  return (
    <div
      role="group"
      aria-label="Color theme"
      className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 p-0.5"
    >
      <button
        type="button"
        onClick={() => setPref('light')}
        aria-pressed={pref === 'light'}
        aria-label="Light theme"
        className={`p-1.5 rounded-md transition-colors ${
          pref === 'light'
            ? 'bg-white dark:bg-slate-950 text-amber-500 shadow-sm'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        <Sun className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => setPref('system')}
        aria-pressed={pref === 'system'}
        aria-label="System theme"
        className={`p-1.5 rounded-md transition-colors ${
          pref === 'system'
            ? 'bg-white dark:bg-slate-950 text-indigo-600 dark:text-indigo-400 shadow-sm'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => setPref('dark')}
        aria-pressed={pref === 'dark'}
        aria-label="Dark theme"
        className={`p-1.5 rounded-md transition-colors ${
          pref === 'dark'
            ? 'bg-white dark:bg-slate-950 text-indigo-400 shadow-sm'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        <Moon className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
