'use client';

import { type RefObject, useEffect } from 'react';

import type { DockPanelId } from '#/helpers/resolveDockLayout.js';
import { useDockStore } from '#/store/useDockStore.js';

/**
 * Clicking inside a cross-origin or same-origin iframe fires `window` `blur` rather than parent
 * `pointerdown`. Watching `window` `blur` while `document.activeElement` is this panel's iframe
 * keeps `lastFocusedId` accurate when two panels are open and the user shrinks the viewport.
 */
export function useIframeFocusTracker(
    id: DockPanelId,
    iframeRef: RefObject<HTMLIFrameElement | null>,
    enabled: boolean,
) {
    useEffect(() => {
        if (!enabled) return;

        const handleWindowBlur = () => {
            if (iframeRef.current && document.activeElement === iframeRef.current) {
                useDockStore.getState().focusPanel(id);
            }
        };

        window.addEventListener('blur', handleWindowBlur);
        return () => window.removeEventListener('blur', handleWindowBlur);
    }, [enabled, id, iframeRef]);
}
