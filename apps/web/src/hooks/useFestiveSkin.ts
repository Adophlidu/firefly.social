import { FESTIVE_SKIN_CHANGE_EVENT, isFestiveSkinApplied } from '@dimensiondev/utils/festiveSkin';
import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
    window.addEventListener(FESTIVE_SKIN_CHANGE_EVENT, onChange);
    return () => window.removeEventListener(FESTIVE_SKIN_CHANGE_EVENT, onChange);
}

function getSnapshot() {
    return isFestiveSkinApplied();
}

function getServerSnapshot() {
    return false;
}

/**
 * Whether the Christmas skin is on, read from `<html data-skin>` (set before the first paint,
 * kept current by `FestiveSkinSync`). False on the server and during hydration, so anything
 * rendered behind it appears after hydration without a mismatch. Styles should key off
 * `html[data-skin='xmas']` instead and need no hook.
 */
export function useFestiveSkin() {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
