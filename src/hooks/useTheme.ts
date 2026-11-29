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

function syncDocumentMeta(resolvedTheme: ResolvedTheme): void {
  if (typeof document === 'undefined') {
    return;
  }

  document.documentElement.dataset.theme = resolvedTheme;

  if (!document.head) {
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
  colorSchemeMeta.content = resolvedTheme;

  const themedMetas = document.head.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  if (themedMetas.length > 0) {
    themedMetas.forEach((meta, idx) => {
      if (idx === 0) {
        meta.removeAttribute('media');
        meta.content = THEME_META_COLORS[resolvedTheme];
      } else {
        meta.remove();
      }
    });
    return;
  }

  const singleThemeMeta = document.createElement('meta');
  singleThemeMeta.name = 'theme-color';
  singleThemeMeta.content = THEME_META_COLORS[resolvedTheme];
  document.head.appendChild(singleThemeMeta);
}

/**
 * Light-first editorial theme hook. Defaults cleanly to Light paper unless
 * the visitor explicitly switches to Dark mode via toggle or shortcut D.
 */
export function useTheme() {
  const [override, setOverride] = useState<ThemeOverride>(() =>
    readStoredOverride(),
  );

  const resolvedTheme: ResolvedTheme = override === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    syncDocumentMeta(resolvedTheme);
  }, [resolvedTheme]);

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
    const next: ResolvedTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    if (next === 'light') {
      try {
        window.localStorage.removeItem(THEME_STORAGE_KEY);
      } catch {
        // Storage disabled; still apply session state
      }
      setOverride(null);
      return;
    }

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } catch {
      // Storage disabled; still apply session state
    }
    setOverride('dark');
  }, [resolvedTheme]);

  return {
    resolvedTheme,
    override,
    toggleTheme,
  };
}
