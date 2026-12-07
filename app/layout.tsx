import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import Providers from '@/components/Providers';
import AppShell from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'StateLab POC | Redux Toolkit vs TanStack Query v5',
  description:
    'Comprehensive interactive architectural POC comparing Redux Toolkit, RTK Query, and TanStack Query v5.',
};

const themeInitScript = `
try {
  var pref = localStorage.getItem('color-scheme');
  var content = (pref === 'light' || pref === 'dark') ? pref : 'light dark';
  var meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute('content', content);
  var sysDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (pref === 'dark' || (!pref && sysDark)) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <head>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body className="min-h-full flex flex-col">
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
