import { useCallback, useState } from 'react';

const KEY = 'maison-ocre-theme';

export function useTheme() {
  const [dark, setDark] = useState<boolean>(() => document.documentElement.classList.contains('dark'));

  const toggle = useCallback(() => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem(KEY, next ? 'dark' : 'light');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return { dark, toggle };
}