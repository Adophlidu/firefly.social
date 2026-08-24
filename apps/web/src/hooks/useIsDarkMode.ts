import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { PREFERS_DARK_QUERY, resolveIsDarkMode } from '@dimensiondev/utils/resolveIsDarkMode';

import { useThemeModeStore } from '#/store/useThemeModeStore.js';

export function useIsDarkMode() {
    const isDarkOS = useMediaQuery(PREFERS_DARK_QUERY);
    const themeMode = useThemeModeStore.use.themeMode();
    return resolveIsDarkMode(themeMode, '', isDarkOS);
}
