import { SiteCookies } from '@dimensiondev/enums';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { useAtomValue } from 'jotai';

import { useCookie } from '#/helpers/getCookies.js';
import { resolveIsDarkMode } from '#/helpers/resolveIsDarkMode.js';
import { themeStorageAtom } from '#/store/theme.js';

export function useIsDarkMode() {
    const rootClass = useCookie(SiteCookies.FireflyRootClass);
    const isDarkOS = useMediaQuery('(prefers-color-scheme: dark)');
    const theme = useAtomValue(themeStorageAtom);
    return resolveIsDarkMode(theme?.state.themeMode, rootClass, isDarkOS);
}
