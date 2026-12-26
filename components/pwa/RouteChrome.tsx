'use client';
import { usePathname } from 'next/navigation';
import AppShell from './AppShell';

const APP_PREFIXES = ['/home', '/chart', '/heming', '/knowledge', '/library', '/me'];

function isAppRoute(pathname: string): boolean {
  return APP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export default function RouteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  if (!isAppRoute(pathname)) return <>{children}</>;
  return <AppShell>{children}</AppShell>;
}
