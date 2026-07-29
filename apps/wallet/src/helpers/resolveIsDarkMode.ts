import type { ThemeMode } from '@dimensiondev/enums';

export function resolveIsDarkMode(themeMode: ThemeMode | undefined, rootClass: string, isDarkOS: boolean) {
    if (themeMode === 'dark') return true;
    if (themeMode === 'light') return false;
    if (themeMode === 'default') return isDarkOS;
    if (rootClass) return rootClass === 'dark';
    return isDarkOS;
}
