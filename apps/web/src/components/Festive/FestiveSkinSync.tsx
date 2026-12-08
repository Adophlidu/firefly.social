'use client';

import {
    applyFestiveSkin,
    FESTIVE_SKIN_PREVIEW_KEY,
    FESTIVE_SKIN_STORAGE_KEY,
    msUntilNextLocalMidnight,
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
 * - another tab, or the parent/iframe document, writes the preference or the QA preview key
 *   (`storage` fires only in the other documents of the origin, so the store is rehydrated),
 * - the calendar crosses into or out of the season while the tab stays open (a timer to the next
 *   local midnight, re-armed each time; background tabs throttle timers, so becoming visible
 *   re-checks too).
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

        let timer: ReturnType<typeof setTimeout> | undefined;
        const armMidnight = () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                sync();
                armMidnight();
            }, msUntilNextLocalMidnight());
        };

        const onStorage = (event: StorageEvent) => {
            // `key` is null when the whole storage was cleared.
            if (event.key === FESTIVE_SKIN_STORAGE_KEY || event.key === null) {
                // Rehydration replaces the state, which triggers the store subscription below.
                void useFestiveSkinStore.persist.rehydrate();
            }
            if (event.key === FESTIVE_SKIN_PREVIEW_KEY || event.key === null) sync();
        };

        const onVisibilityChange = () => {
            if (document.visibilityState !== 'visible') return;
            sync();
            armMidnight();
        };

        const unsubscribeStore = useFestiveSkinStore.subscribe(onStoreChange);
        const unsubscribeHydration = useFestiveSkinStore.persist.onFinishHydration(sync);
        window.addEventListener('storage', onStorage);
        document.addEventListener('visibilitychange', onVisibilityChange);

        sync();
        armMidnight();

        return () => {
            clearTimeout(timer);
            unsubscribeStore();
            unsubscribeHydration();
            window.removeEventListener('storage', onStorage);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, []);

    return null;
});
