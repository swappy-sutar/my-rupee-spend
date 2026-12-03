import { create } from 'zustand';

const STORAGE_KEY = 'spendwise-theme';

function getSystemPrefersDark() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolveTheme(mode) {
  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';
  return getSystemPrefersDark() ? 'dark' : 'light';
}

function applyThemeToDom(resolved) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (resolved === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', resolved === 'dark' ? '#15121C' : '#FAF7FF');
  }
}

function readInitialMode() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    // ignore storage errors
  }
  return 'system';
}

const initialMode = readInitialMode();
const initialResolved = resolveTheme(initialMode);
applyThemeToDom(initialResolved);

export const useThemeStore = create((set, get) => ({
  mode: initialMode,
  resolvedTheme: initialResolved,

  setThemeMode: (mode) => {
    const valid = mode === 'light' || mode === 'dark' || mode === 'system' ? mode : 'system';
    try {
      localStorage.setItem(STORAGE_KEY, valid);
    } catch {
      // ignore storage errors
    }
    const resolved = resolveTheme(valid);
    applyThemeToDom(resolved);
    set({ mode: valid, resolvedTheme: resolved });
  },

  toggleTheme: () => {
    const next = get().resolvedTheme === 'dark' ? 'light' : 'dark';
    get().setThemeMode(next);
  },

  syncWithSystem: () => {
    if (get().mode === 'system') {
      const resolved = resolveTheme('system');
      applyThemeToDom(resolved);
      set({ resolvedTheme: resolved });
    }
  },
}));

if (typeof window !== 'undefined' && window.matchMedia) {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', () => {
    useThemeStore.getState().syncWithSystem();
  });
}
