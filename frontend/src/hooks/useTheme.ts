import { useEffect } from 'react';
import { useConfigStore } from '../store';

export function useTheme(): void {
  const theme = useConfigStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.colorScheme = theme;
  }, [theme]);
}
