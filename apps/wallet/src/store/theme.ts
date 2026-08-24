import type { ThemeMode } from '@dimensiondev/enums';
import { THEME_STORAGE_KEY } from '@dimensiondev/utils/resolveIsDarkMode';
import { atomWithStorage, createJSONStorage } from 'jotai/utils';

export const themeStorageAtom = atomWithStorage<{
    state: {
        themeMode: ThemeMode;
    };
    version: number;
} | null>(
    THEME_STORAGE_KEY,
    null,
    typeof window !== 'undefined' ? createJSONStorage(() => window.localStorage) : undefined,
    {
        getOnInit: true,
    },
);
