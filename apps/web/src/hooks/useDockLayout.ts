'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import {
    DOCK_ATTACHED_WALLET_RESERVED_WIDTH,
    type DockPanelId,
    type DockPlacement,
    HIDDEN_DOCK_PLACEMENT,
    resolveDockLayout,
} from '#/helpers/resolveDockLayout.js';
import { isWalletActivelyAttached, useDockStore } from '#/store/useDockStore.js';

function subscribeToResize(onChange: () => void) {
    window.addEventListener('resize', onChange);
    return () => window.removeEventListener('resize', onChange);
}

function readViewportWidth() {
    return document.documentElement.clientWidth;
}

/**
 * Viewport width the dock lays out against; 0 on the server. Reads `clientWidth`, not
 * `innerWidth`, so scrollbars are excluded.
 */
export function useDockViewportWidth() {
    return useSyncExternalStore(subscribeToResize, readViewportWidth, () => 0);
}

function measureSidebarRight(): number {
    if (typeof document === 'undefined') return 0;
    const sidebar = document.querySelector<HTMLElement>('[data-sidebar]');
    if (!sidebar) return 0;
    const style = window.getComputedStyle(sidebar);
    if (style.display === 'none' || style.visibility === 'hidden') return 0;
    const rect = sidebar.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.round(rect.right));
}

/**
 * Tracks the live right edge of the desktop navigation sidebar (`[data-sidebar]`) across
 * route mode transitions (`expanded` / `compact` / `none`) and viewport resizes, publishing the
 * single shared measurement into `useDockStore` with rAF coalescing.
 */
export function useDockSidebarRight(viewportWidth: number, routeKey?: string): number {
    const sidebarRight = useDockStore.use.sidebarRight();
    const setSidebarRight = useDockStore.use.setSidebarRight();

    useEffect(() => {
        if (viewportWidth <= 0) {
            setSidebarRight(0);
            return;
        }

        let rafId: number | null = null;
        const update = () => {
            setSidebarRight(measureSidebarRight());
        };
        const scheduleUpdate = () => {
            if (rafId !== null) return;
            rafId = window.requestAnimationFrame(() => {
                rafId = null;
                update();
            });
        };

        let resizeObserver: ResizeObserver | null = null;
        let sidebarMutationObserver: MutationObserver | null = null;
        let observedSidebar: HTMLElement | null = null;

        const attachSidebarObserver = () => {
            const sidebar = document.querySelector<HTMLElement>('[data-sidebar]');
            if (sidebar === observedSidebar) return;
            if (observedSidebar) {
                resizeObserver?.unobserve(observedSidebar);
                observedSidebar.removeEventListener('transitionend', scheduleUpdate);
                sidebarMutationObserver?.disconnect();
            }
            observedSidebar = sidebar;
            if (sidebar) {
                resizeObserver?.observe(sidebar);
                sidebar.addEventListener('transitionend', scheduleUpdate);
                sidebarMutationObserver?.observe(sidebar, {
                    attributes: true,
                    attributeFilter: ['data-sidebar-mode'],
                });
            }
            scheduleUpdate();
        };

        if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(scheduleUpdate);
        }
        if (typeof MutationObserver !== 'undefined') {
            sidebarMutationObserver = new MutationObserver(scheduleUpdate);
        }

        attachSidebarObserver();
        update();

        const rootMutationObserver =
            typeof MutationObserver !== 'undefined'
                ? new MutationObserver(() => {
                      attachSidebarObserver();
                      scheduleUpdate();
                  })
                : null;

        rootMutationObserver?.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-aside-hidden', 'data-chat-lifted', 'data-agent'],
        });

        const appShell = document.querySelector<HTMLElement>('[data-app-shell]');
        if (appShell) {
            rootMutationObserver?.observe(appShell, {
                childList: true,
                attributes: true,
                attributeFilter: ['data-app-shell'],
            });
        }

        window.addEventListener('resize', scheduleUpdate);

        return () => {
            if (rafId !== null) window.cancelAnimationFrame(rafId);
            window.removeEventListener('resize', scheduleUpdate);
            if (observedSidebar) observedSidebar.removeEventListener('transitionend', scheduleUpdate);
            resizeObserver?.disconnect();
            sidebarMutationObserver?.disconnect();
            rootMutationObserver?.disconnect();
        };
    }, [routeKey, setSidebarRight, viewportWidth]);

    return sidebarRight;
}

/**
 * True only after an open panel has painted at least one frame at its initial coordinates,
 * resetting immediately when closed. Prevents panels from sliding horizontally across the screen
 * from stale closed coordinates while preserving smooth transitions for live column shifts.
 */
export function useSettledOpen(isOpen: boolean): boolean {
    const [settled, setSettled] = useState(false);

    useEffect(() => {
        if (!isOpen) {
            setSettled(false);
            return;
        }

        let frame = window.requestAnimationFrame(() => {
            frame = window.requestAnimationFrame(() => setSettled(true));
        });
        return () => window.cancelAnimationFrame(frame);
    }, [isOpen]);

    return isOpen && settled;
}

/** True when Firefly Wallet is currently expanded AND attached to the far-right viewport edge. */
export function useIsWalletAttached(): boolean {
    const viewportWidth = useDockViewportWidth();
    const panels = useDockStore.use.panels();
    const walletAttachDefault = useDockStore.use.walletAttachDefault();
    const walletAttachOverride = useDockStore.use.walletAttachOverride();

    return isWalletActivelyAttached({ panels, walletAttachDefault, walletAttachOverride }, viewportWidth);
}

/**
 * Placement of one dock panel derived from the unified dock store, viewport width,
 * left sidebar right edge, right-attached wallet column (if active), and Dock capsule position.
 */
export function useDockPlacement(id: DockPanelId): DockPlacement {
    const viewportWidth = useDockViewportWidth();
    const sidebarRight = useDockStore.use.sidebarRight();
    const panels = useDockStore.use.panels();
    const expandedOrder = useDockStore.use.expandedOrder();
    const walletAttachDefault = useDockStore.use.walletAttachDefault();
    const walletAttachOverride = useDockStore.use.walletAttachOverride();
    const dockX = useDockStore.use.dockX();
    const dockWidth = useDockStore.use.dockWidth();
    const availableSlots = useDockStore.use.availableSlots();
    const dmChip = useDockStore.use.dmChip();

    const hasDockCapsule = availableSlots.wallet || availableSlots.chat || availableSlots.groupChat || dmChip !== null;
    const isWalletAttached = isWalletActivelyAttached(
        { panels, walletAttachDefault, walletAttachOverride },
        viewportWidth,
    );

    return useMemo(() => {
        const mountedIds = (Object.keys(panels) as DockPanelId[]).filter((key) => panels[key] !== 'closed');
        if (!mountedIds.includes(id)) return HIDDEN_DOCK_PLACEMENT;

        const layout = resolveDockLayout({
            viewportWidth,
            sidebarRight,
            dockWidth,
            dockX,
            attachedPanelId: isWalletAttached ? 'wallet' : null,
            attachedRightWidth: isWalletAttached ? DOCK_ATTACHED_WALLET_RESERVED_WIDTH : 0,
            hasDockCapsule,
            expandedOrder,
            mountedIds,
        });
        return layout[id] ?? HIDDEN_DOCK_PLACEMENT;
    }, [dockWidth, dockX, expandedOrder, hasDockCapsule, id, isWalletAttached, panels, sidebarRight, viewportWidth]);
}
