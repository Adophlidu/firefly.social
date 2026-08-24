import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { bom } from '@dimensiondev/utils/bom';
import { PREFERS_DARK_QUERY, readRootClassFromCookie, resolveIsDarkMode } from '@dimensiondev/utils/resolveIsDarkMode';
import { useAtomValue } from 'jotai';

import { themeStorageAtom } from '#/store/theme.js';

export function useIsDarkMode() {
    const rootClass = readRootClassFromCookie(bom.document?.cookie ?? '');
    const isDarkOS = useMediaQuery(PREFERS_DARK_QUERY);
    const theme = useAtomValue(themeStorageAtom);
    return resolveIsDarkMode(theme?.state.themeMode, rootClass, isDarkOS);
}
