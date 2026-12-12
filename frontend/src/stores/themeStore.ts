import { create } from 'zustand';

export type ThemePreference = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = 'janasetu_theme';

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolveTheme(pref: ThemePreference): 'light' | 'dark' {
  if (pref === 'system') return getSystemDark() ? 'dark' : 'light';
  return pref;
}

function applyThemeToDocument(resolved: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (resolved === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-theme', resolved);
}

function readStoredPreference(): ThemePreference {
  if (typeof localStorage === 'undefined') return 'light';
  const raw = localStorage.getItem(THEME_STORAGE_KEY);
  if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  return 'light';
}

interface ThemeState {
  theme: ThemePreference;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemePreference) => void;
  toggleTheme: () => void;
  initSystemListener: () => () => void;
}

const initialPref = readStoredPreference();
const initialResolved = resolveTheme(initialPref);
applyThemeToDocument(initialResolved);

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: initialPref,
  resolvedTheme: initialResolved,

  setTheme: (theme) => {
    const resolved = resolveTheme(theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
    applyThemeToDocument(resolved);
    set({ theme, resolvedTheme: resolved });
  },

  toggleTheme: () => {
    const next: ThemePreference = get().resolvedTheme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },

  initSystemListener: () => {
    if (typeof window === 'undefined' || !window.matchMedia) return () => {};
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (get().theme === 'system') {
        const resolved = mq.matches ? 'dark' : 'light';
        applyThemeToDocument(resolved);
        set({ resolvedTheme: resolved });
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  },
}));
