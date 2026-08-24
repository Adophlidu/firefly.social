import { type MouseEvent, useMemo } from 'react';

import { captureTokenDetailProfileClickEvent } from '#/providers/telemetry/captureTokenDetailEvent.js';

const PROFILE_LINK_SELECTOR = 'a[href*="/profile/"]';

/**
 * Capture-bubble handler for token detail category roots: profile links live
 * inside feed cells, swap rows, and holder rows, so listening on the root (and
 * matching the click target's closest profile anchor) covers them all without
 * touching each child component.
 */
export function useTokenDetailProfileClickCapture() {
    const onClickCapture = useMemo(
        () => (event: MouseEvent<HTMLElement>) => {
            const target = event.target as HTMLElement | null;
            if (!target || typeof target.closest !== 'function') return;
            if (target.closest(PROFILE_LINK_SELECTOR)) captureTokenDetailProfileClickEvent();
        },
        [],
    );
    return { onClickCapture };
}
