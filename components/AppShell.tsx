'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  Database,
  FlaskConical,
  Layers,
  Menu,
  Server,
  X,
  Zap,
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import ObservatoryDock from './ObservatoryDock';
import ToastStack from './ToastStack';

const NAV_ITEMS = [
  { href: '/', label: 'Arena & Matrix', icon: FlaskConical, accent: 'text-indigo-500' },
  { href: '/redux-poc', label: 'Redux & RTK Suite', icon: Database, accent: 'text-purple-500' },
  { href: '/query-poc', label: 'TanStack Query v5', icon: Zap, accent: 'text-emerald-500' },
  { href: '/ssr-hydration', label: 'SSR Hydration', icon: Server, accent: 'text-sky-500' },
  { href: '/sample-poc', label: 'Naive useEffect', icon: Layers, accent: 'text-amber-500' },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [dockOpen, setDockOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-dvh flex flex-col pb-16">
      <a
        href="#main-content"
        className="visually-hidden fixed top-2 left-2 z-50 px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold shadow-lg"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-600 via-purple-600 to-emerald-500 flex items-center justify-center text-white font-bold shadow-md">
              SL
            </div>
            <div>
              <div className="font-bold text-base tracking-tight text-slate-900 dark:text-white leading-none">
                StateLab POC
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Redux Toolkit vs TanStack Query
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-100 dark:bg-slate-800/90 text-slate-950 dark:text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${item.accent}`} aria-hidden="true" />
                  <span>{item.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 bottom-0.5 h-0.5 rounded-full bg-indigo-500"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              aria-expanded={dockOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                dockOpen
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-indigo-500" aria-hidden="true" />
              <span className="hidden sm:inline">Observatory</span>
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile"
            className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 space-y-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 ${
                    active
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${item.accent}`} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className={`flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 outline-none ${
          dockOpen ? 'pb-72' : 'pb-16'
        }`}
      >
        {children}
      </main>

      <ToastStack />
      <ObservatoryDock isOpen={dockOpen} onToggle={() => setDockOpen((v) => !v)} />
    </div>
  );
}
