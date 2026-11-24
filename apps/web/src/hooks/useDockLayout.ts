'use client';

import { useMemo, useSyncExternalStore } from 'react';

import {
    type DockCompanion,
    type DockCompanionId,
    type DockPlacement,
    HIDDEN_DOCK_PLACEMENT,
    resolveDockLayout,
} from '#/helpers/resolveDockLayout.js';
import { useWalletDockPresence } from '#/hooks/useWalletDockPresence.js';
import { useDockStore } from '#/store/useDockStore.js';

function subscribeToResize(onChange: () => void) {
    window.addEventListener('resize', onChange);
    return () => window.removeEventListener('resize', onChange);
}

function readViewportWidth() {
    return document.documentElement.clientWidth;
}

/**
 * Viewport width the dock lays out against; 0 (a single column) on the server. The root's client
 * width, not `innerWidth`: it leaves out the scrollbar, like the dock's fixed `w-full` container.
 */
function useViewportWidth() {
    return useSyncExternalStore(subscribeToResize, readViewportWidth, () => 0);
}

/**
 * Placement of one dock companion, derived from the dock store, the wallet drawer's presence and
 * the viewport: a panel column, a launcher in the stack, or hidden (also for a closed companion
 * without an idle launcher). It re-renders on every resize, so call it only while the companion
 * is open or shows its idle launcher.
 *
 * `isWalletMountable`: whether the layout mounts the wallet on this page (`canMountFireflyWallet`).
 */
export function useDockPlacement(id: DockCompanionId, isWalletMountable: boolean): DockPlacement {
    const viewportWidth = useViewportWidth();
    const wallet = useWalletDockPresence(isWalletMountable);
    const companions = useDockStore.use.companions();
    const order = useDockStore.use.order();
    const idleLaunchers = useDockStore.use.idleLaunchers();

    return useMemo(() => {
        const open: DockCompanion[] = [];
        for (const entry of order) {
            const state = companions[entry];
            if (state !== 'closed') open.push({ id: entry, state });
        }

        const layout = resolveDockLayout({
            viewportWidth,
            walletOpen: wallet.isOpen,
            walletAffordance: wallet.closedAffordance,
            companions: open,
            idleLaunchers,
        });
        return layout[id] ?? HIDDEN_DOCK_PLACEMENT;
    }, [companions, id, idleLaunchers, order, viewportWidth, wallet.closedAffordance, wallet.isOpen]);
}
