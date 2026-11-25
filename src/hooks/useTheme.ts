import { useCallback, useEffect, useState } from 'react';
import {
  THEME_META_COLORS,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemeOverride,
} from '../lib/theme';

function readStoredOverride(): ThemeOverride {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function readSystemTheme(): ResolvedTheme {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function syncDocumentMeta(
  override: ThemeOverride,
  resolvedTheme: ResolvedTheme,
): void {
  if (typeof document === 'undefined' || !document.head) {
    return;
  }

  let colorSchemeMeta = document.head.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]',
  );
  if (!colorSchemeMeta) {
    colorSchemeMeta = document.createElement('meta');
    colorSchemeMeta.name = 'color-scheme';
    document.head.appendChild(colorSchemeMeta);
  }
  colorSchemeMeta.content = override ?? 'light dark';

  const lightThemeMeta = document.head.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"][data-scheme="light"], meta[name="theme-color"][media*="light"]',
  );
  const darkThemeMeta = document.head.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"][data-scheme="dark"], meta[name="theme-color"][media*="dark"]',
  );

  if (lightThemeMeta && darkThemeMeta) {
    lightThemeMeta.dataset.scheme = 'light';
    darkThemeMeta.dataset.scheme = 'dark';
    if (override === 'light') {
      lightThemeMeta.media = 'all';
      darkThemeMeta.media = 'not all';
    } else if (override === 'dark') {
      lightThemeMeta.media = 'not all';
      darkThemeMeta.media = 'all';
    } else {
      lightThemeMeta.media = '(prefers-color-scheme: light)';
      darkThemeMeta.media = '(prefers-color-scheme: dark)';
    }
    return;
  }

  let singleThemeMeta = document.head.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  if (!singleThemeMeta) {
    singleThemeMeta = document.createElement('meta');
    singleThemeMeta.name = 'theme-color';
    document.head.appendChild(singleThemeMeta);
  }
  singleThemeMeta.content = THEME_META_COLORS[resolvedTheme];
}

export function useTheme() {
  const [override, setOverride] = useState<ThemeOverride>(() =>
    readStoredOverride(),
  );
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() =>
    readSystemTheme(),
  );

  const resolvedTheme: ResolvedTheme = override ?? systemTheme;

  useEffect(() => {
    syncDocumentMeta(override, resolvedTheme);
  }, [override, resolvedTheme]);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (event: MediaQueryListEvent) => {
      // Update tracked OS scheme only; never erase an explicit stored override.
      setSystemTheme(event.matches ? 'dark' : 'light');
    };

    mediaQuery.addEventListener('change', handleMediaChange);
    return () => {
      mediaQuery.removeEventListener('change', handleMediaChange);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY && event.key !== null) {
        return;
      }
      setOverride(readStoredOverride());
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const currentResolved: ResolvedTheme = override ?? systemTheme;
    const target: ResolvedTheme = currentResolved === 'dark' ? 'light' : 'dark';

    if (target === systemTheme) {
      try {
        window.localStorage.removeItem(THEME_STORAGE_KEY);
      } catch {
        // Storage disabled; still apply session state
      }
      setOverride(null);
      return;
    }

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, target);
    } catch {
      // Storage disabled; still apply session state
    }
    setOverride(target);
  }, [override, systemTheme]);

  return {
    resolvedTheme,
    override,
    isFollowingSystem: override === null,
    toggleTheme,
  };
}
