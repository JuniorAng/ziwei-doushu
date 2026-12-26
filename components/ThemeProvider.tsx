'use client';
import { createContext, useContext, useEffect, useState } from 'react';

export type Theme = 'dark' | 'light';
export type ThemeSetting = Theme | 'system';

const ThemeContext = createContext<{
  theme: Theme;
  setting: ThemeSetting;
  toggle: () => void;
  setThemeSetting: (setting: ThemeSetting) => void;
}>({ theme: 'dark', setting: 'dark', toggle: () => {}, setThemeSetting: () => {} });

function resolveTheme(setting: ThemeSetting): Theme {
  if (setting !== 'system') return setting;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'dark';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // First client render must match SSR (dark) so hydrated inline styles update
  // correctly when the saved light theme is applied after mount.
  const [theme, setTheme] = useState<Theme>('dark');
  const [setting, setSetting] = useState<ThemeSetting>('dark');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem('ziwei-theme');
    const next: ThemeSetting = saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'dark';
    setSetting(next);
    setTheme(resolveTheme(next));
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    localStorage.setItem('ziwei-theme', setting);
  }, [theme, setting, mounted]);

  useEffect(() => {
    if (!mounted || setting !== 'system' || typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setTheme(media.matches ? 'dark' : 'light');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [setting, mounted]);

  const setThemeSetting = (next: ThemeSetting) => {
    const root = document.documentElement;
    root.classList.add('theme-transitioning');
    setSetting(next);
    setTheme(resolveTheme(next));
    setTimeout(() => root.classList.remove('theme-transitioning'), 420);
  };

  const toggle = () => setThemeSetting(theme === 'dark' ? 'light' : 'dark');

  return (
    <ThemeContext.Provider value={{ theme, setting, toggle, setThemeSetting }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
