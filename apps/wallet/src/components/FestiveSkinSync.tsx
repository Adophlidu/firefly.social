import {
    applyFestiveSkin,
    FESTIVE_SKIN_STORAGE_KEY,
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
 * `storage` fires here when the parent apps/web document (or another tab) writes the preference;
 * `key` is null when storage was cleared. Becoming visible re-reads it too, in case an event was
 * missed while the tab was in the background.
 */
export const FestiveSkinSync = memo(function FestiveSkinSync() {
    useEffect(() => {
        const sync = () => applyFestiveSkin(resolveFestiveSkinActive(readFestiveSkinPreference()));

        const onStorage = (event: StorageEvent) => {
            if (event.key === null || event.key === FESTIVE_SKIN_STORAGE_KEY) sync();
        };

        const onVisibilityChange = () => {
            if (document.visibilityState !== 'visible') return;
            sync();
        };

        window.addEventListener('storage', onStorage);
        document.addEventListener('visibilitychange', onVisibilityChange);
        sync();

        return () => {
            window.removeEventListener('storage', onStorage);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, []);

    return null;
});
