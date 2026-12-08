import {
    applyFestiveSkin,
    FESTIVE_SKIN_PREVIEW_KEY,
    FESTIVE_SKIN_STORAGE_KEY,
    msUntilNextLocalMidnight,
    readFestiveSkinPreference,
    resolveFestiveSkinActive,
} from '@dimensiondev/utils/festiveSkin';
import { memo, useEffect } from 'react';

/**
 * Keeps `<html data-skin>` current after the pre-paint script in `routes/__root.tsx` made the
 * first call. The wallet has no store of its own for the skin: apps/web owns the preference and
 * writes it to the shared same-origin localStorage, so this re-reads it whenever it may have
 * changed. Renders nothing.
 *
 * - `storage` fires here when the parent apps/web document (or another tab) writes the
 *   preference or the QA preview key; `key` is null when storage was cleared.
 * - A timer to the next local midnight, re-armed each time, catches the season opening or
 *   closing while the wallet stays open; background tabs throttle timers, so becoming visible
 *   re-checks as well.
 */
export const FestiveSkinSync = memo(function FestiveSkinSync() {
    useEffect(() => {
        const sync = () => applyFestiveSkin(resolveFestiveSkinActive(readFestiveSkinPreference()));

        let timer: ReturnType<typeof setTimeout> | undefined;
        const armMidnight = () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                sync();
                armMidnight();
            }, msUntilNextLocalMidnight());
        };

        const onStorage = (event: StorageEvent) => {
            if (
                event.key === null ||
                event.key === FESTIVE_SKIN_STORAGE_KEY ||
                event.key === FESTIVE_SKIN_PREVIEW_KEY
            ) {
                sync();
            }
        };

        const onVisibilityChange = () => {
            if (document.visibilityState !== 'visible') return;
            sync();
            armMidnight();
        };

        window.addEventListener('storage', onStorage);
        document.addEventListener('visibilitychange', onVisibilityChange);
        sync();
        armMidnight();

        return () => {
            clearTimeout(timer);
            window.removeEventListener('storage', onStorage);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, []);

    return null;
});
