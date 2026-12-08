'use client';

import {
    applyFestiveSkin,
    FESTIVE_SKIN_STORAGE_KEY,
    readFestiveSkinPreference,
    resolveFestiveSkinActive,
} from '@dimensiondev/utils/festiveSkin';
import { memo, useEffect } from 'react';

import { useFestiveSkinStore } from '#/store/useFestiveSkinStore.js';

/**
 * Keeps `<html data-skin>` equal to `resolveFestiveSkinActive(preference)` after the pre-paint
 * script (FESTIVE_SKIN_INIT_SCRIPT) made the first call. Renders nothing and holds no React
 * state: the attribute is the single source every consumer reads.
 *
 * Re-evaluates when
 * - the store changes in this tab (the Settings switch),
 * - another tab, or the parent/iframe document, writes the preference (`storage` fires only in
 *   the other documents of the origin, so the store is rehydrated),
 * - the tab becomes visible again, in case an event was missed in the background.
 */
export const FestiveSkinSync = memo(function FestiveSkinSync() {
    useEffect(() => {
        // Persist hydrates from localStorage on its own schedule, and until it has the store holds
        // the default `auto`, which may disagree with what the pre-paint script read. It may also
        // never hydrate at all: with storage blocked, or with a corrupt payload, zustand leaves
        // `hasHydrated()` false for good. So before the store has said anything, read the
        // preference the way the script does; once it has (hydration, or the Settings switch,
        // which must work even when nothing can be persisted), the store is the truth.
        let storeSpoke = false;
        const sync = () => {
            const preference =
                storeSpoke || useFestiveSkinStore.persist.hasHydrated()
                    ? useFestiveSkinStore.getState().preference
                    : readFestiveSkinPreference();
            applyFestiveSkin(resolveFestiveSkinActive(preference));
        };
        const onStoreChange = () => {
            storeSpoke = true;
            sync();
        };

        const onStorage = (event: StorageEvent) => {
            // `key` is null when the whole storage was cleared.
            if (event.key === FESTIVE_SKIN_STORAGE_KEY || event.key === null) {
                // Rehydration replaces the state, which triggers the store subscription below.
                void useFestiveSkinStore.persist.rehydrate();
            }
        };

        const onVisibilityChange = () => {
            if (document.visibilityState !== 'visible') return;
            sync();
        };

        const unsubscribeStore = useFestiveSkinStore.subscribe(onStoreChange);
        const unsubscribeHydration = useFestiveSkinStore.persist.onFinishHydration(sync);
        window.addEventListener('storage', onStorage);
        document.addEventListener('visibilitychange', onVisibilityChange);

        sync();

        return () => {
            unsubscribeStore();
            unsubscribeHydration();
            window.removeEventListener('storage', onStorage);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, []);

    return null;
});
