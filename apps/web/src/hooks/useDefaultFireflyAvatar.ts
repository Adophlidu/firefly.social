import { FALLBACK_AVATAR_DARK, FALLBACK_AVATAR_LIGHT } from '@dimensiondev/ui/fallbackImages';

import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';

export function useDefaultFireflyAvatar() {
    const isDarkMode = useIsDarkMode();

    return isDarkMode ? FALLBACK_AVATAR_DARK : FALLBACK_AVATAR_LIGHT;
}
