import { create } from 'zustand';

import { createSelectors } from '#/helpers/createSelector.js';
import { readDockViewportWidth } from '#/helpers/readDockViewportWidth.js';
import {
    DOCK_ATTACH_MIN_WIDTH,
    type DockPanelId,
    type DockPanelState,
    resolveDockMaxPanels,
} from '#/helpers/resolveDockLayout.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

type DockSlotId = Exclude<DockPanelId, 'dm'>;

type WalletAttachMode = 'attached' | 'floating';

export interface DockDmChip {
    label: string;
    name: string;
    avatarUrl?: string;
}

export interface DockChatBadge {
    isStreaming: boolean;
    hasUnreadReply: boolean;
}

interface DockState {
    /** Lifecycle of each dockable panel. In-memory only: a refresh starts clean. */
    panels: Record<DockPanelId, DockPanelState>;
    /** Currently expanded panels in open order: index 0 = earliest/rightmost, index 1 = left. */
    expandedOrder: DockPanelId[];
    /** Most recently clicked, opened, or focused panel; kept when resizing below 1200px. */
    lastFocusedId: DockPanelId | null;
    /** Route-level default attach mode for Firefly Wallet (true on Perps & Prediction detail). */
    walletAttachDefault: boolean;
    /** User's explicit attach/detach override for the current route family (in-memory). */
    walletAttachOverride: WalletAttachMode | null;
    /** User-dragged horizontal left offset of the Dock capsule (px), or `null` for default right edge. */
    dockX: number | null;
    /** Measured capsule width (px) used to align open panels above the capsule. */
    dockWidth: number;
    /** Live right edge of the desktop navigation sidebar (`[data-sidebar]`) in viewport px. */
    sidebarRight: number;
    /** True while actively pointer-dragging the capsule (suspends panel horizontal transition lag). */
    isDragging: boolean;
    /** Whether each persistent slot is currently available on this route/account. */
    availableSlots: Record<DockSlotId, boolean>;
    /** Live streaming / unread reply badge for the Firefly AI Dock icon. */
    chatBadge: DockChatBadge;
    /** Ephemeral 1:1 DM chip shown in the Dock capsule while a DM session is active/minimized. */
    dmChip: DockDmChip | null;
    /** Preload callback for the Firefly AI chunk when hovering/focusing its Dock icon. */
    chatWarmUp: (() => void) | null;

    open: (id: DockPanelId, viewportWidth?: number) => void;
    toggle: (id: DockPanelId, viewportWidth?: number) => void;
    minimize: (id: DockPanelId) => void;
    restore: (id: DockPanelId, viewportWidth?: number) => void;
    close: (id: DockPanelId) => void;
    focusPanel: (id: DockPanelId) => void;
    enforceViewportLimit: (viewportWidth: number) => void;
    syncWalletOpen: (isOpen: boolean, viewportWidth?: number) => void;
    setWalletAttachDefault: (isDefault: boolean) => void;
    setWalletAttachMode: (mode: WalletAttachMode) => void;
    toggleWalletAttach: () => void;
    setDockX: (x: number | null) => void;
    setDockWidth: (width: number) => void;
    setSidebarRight: (right: number) => void;
    setIsDragging: (dragging: boolean) => void;
    setSlotAvailable: (id: DockSlotId, available: boolean) => void;
    setChatBadge: (badge: DockChatBadge) => void;
    setDmChip: (chip: DockDmChip | null) => void;
    setChatWarmUp: (warmUp: (() => void) | null) => void;
}

const INITIAL_PANELS: Record<DockPanelId, DockPanelState> = {
    wallet: 'closed',
    chat: 'closed',
    groupChat: 'closed',
    dm: 'closed',
};

const INITIAL_SLOTS: Record<DockSlotId, boolean> = {
    wallet: false,
    chat: false,
    groupChat: false,
};

const INITIAL_CHAT_BADGE: DockChatBadge = {
    isStreaming: false,
    hasUnreadReply: false,
};

function readViewportWidth(override?: number) {
    if (typeof override === 'number') return override;
    return readDockViewportWidth();
}

function syncGlobalWalletOpen(isOpen: boolean) {
    const globalState = useGlobalState.getState();
    if (globalState.fireflyWalletIsOpen !== isOpen) {
        globalState.updateFireflyWalletIsOpen(isOpen);
    }
}

function resolveNextFocusedId(expandedOrder: DockPanelId[], currentFocused: DockPanelId | null): DockPanelId | null {
    if (currentFocused && expandedOrder.includes(currentFocused)) return currentFocused;
    return expandedOrder.at(-1) ?? null;
}

/** Resolved attach preference for the wallet pane on the current route. */
function resolveWalletAttachPreference(
    state: Pick<DockState, 'walletAttachDefault' | 'walletAttachOverride'>,
): WalletAttachMode {
    return state.walletAttachOverride ?? (state.walletAttachDefault ? 'attached' : 'floating');
}

/** True when Firefly Wallet is currently open AND actively attached to the far-right edge. */
export function isWalletActivelyAttached(
    state: Pick<DockState, 'panels' | 'walletAttachDefault' | 'walletAttachOverride'>,
    viewportWidth: number,
): boolean {
    return (
        viewportWidth >= DOCK_ATTACH_MIN_WIDTH &&
        state.panels.wallet === 'expanded' &&
        resolveWalletAttachPreference(state) === 'attached'
    );
}

/**
 * Computes the next `panels` and `expandedOrder` when expanding `id` under `maxPanels`.
 * If `id` is already expanded and within `maxPanels`, columns stay stable and only focus updates.
 * When the wallet pane is actively attached in wide mode (>= 1280px), opening another floating
 * panel swaps the floating slot instead of evicting the attached wallet. Otherwise, the
 * earliest-opened panel is evicted to `minimized`.
 */
function expandPanel(
    state: Pick<DockState, 'panels' | 'expandedOrder' | 'walletAttachDefault' | 'walletAttachOverride'>,
    id: DockPanelId,
    maxPanels: number,
    viewportWidth: number,
): { panels: Record<DockPanelId, DockPanelState>; expandedOrder: DockPanelId[]; evictedWallet: boolean } {
    if (
        state.panels[id] === 'expanded' &&
        state.expandedOrder.includes(id) &&
        state.expandedOrder.length <= maxPanels
    ) {
        return { panels: state.panels, expandedOrder: state.expandedOrder, evictedWallet: false };
    }

    const nextPanels = { ...state.panels, [id]: 'expanded' as const };
    const others = state.expandedOrder.filter((entry) => entry !== id);
    const evictCount = Math.max(0, others.length + 1 - maxPanels);

    let evicted: DockPanelId[] = [];
    let kept: DockPanelId[] = others;

    if (evictCount > 0) {
        const protectAttachedWallet =
            maxPanels >= 2 && id !== 'wallet' && isWalletActivelyAttached(state, viewportWidth);

        if (protectAttachedWallet) {
            const floatingOthers = others.filter((entry) => entry !== 'wallet');
            const evictedFloating = floatingOthers.slice(0, evictCount);
            const evictedSet = new Set<DockPanelId>(evictedFloating);
            evicted = evictedFloating;
            kept = others.filter((entry) => !evictedSet.has(entry));
        } else {
            evicted = others.slice(0, evictCount);
            kept = others.slice(evictCount);
        }
    }

    let evictedWallet = false;
    for (const evictedId of evicted) {
        nextPanels[evictedId] = 'minimized';
        if (evictedId === 'wallet') evictedWallet = true;
    }

    return {
        panels: nextPanels,
        expandedOrder: [...kept, id],
        evictedWallet,
    };
}

const useDockStoreBase = create<DockState>((set, get) => ({
    panels: { ...INITIAL_PANELS },
    expandedOrder: [],
    lastFocusedId: null,
    walletAttachDefault: false,
    walletAttachOverride: null,
    dockX: null,
    dockWidth: 0,
    sidebarRight: 0,
    isDragging: false,
    availableSlots: { ...INITIAL_SLOTS },
    chatBadge: { ...INITIAL_CHAT_BADGE },
    dmChip: null,
    chatWarmUp: null,

    open: (id, viewportWidth) => {
        const width = readViewportWidth(viewportWidth);
        const maxPanels = resolveDockMaxPanels(width);
        let evictedWallet = false;

        set((state) => {
            const next = expandPanel(state, id, maxPanels, width);
            evictedWallet = next.evictedWallet;
            return {
                panels: next.panels,
                expandedOrder: next.expandedOrder,
                lastFocusedId: id,
            };
        });

        if (id === 'wallet') syncGlobalWalletOpen(true);
        else if (evictedWallet) syncGlobalWalletOpen(false);
    },

    toggle: (id, viewportWidth) => {
        if (get().panels[id] === 'expanded') {
            get().minimize(id);
        } else {
            get().open(id, viewportWidth);
        }
    },

    minimize: (id) => {
        if (get().panels[id] !== 'expanded') return;

        set((state) => {
            const expandedOrder = state.expandedOrder.filter((entry) => entry !== id);
            return {
                panels: { ...state.panels, [id]: 'minimized' },
                expandedOrder,
                lastFocusedId: resolveNextFocusedId(expandedOrder, state.lastFocusedId),
            };
        });

        if (id === 'wallet') syncGlobalWalletOpen(false);
    },

    restore: (id, viewportWidth) => {
        if (get().panels[id] !== 'minimized') return;
        get().open(id, viewportWidth);
    },

    close: (id) => {
        if (get().panels[id] === 'closed') return;

        set((state) => {
            const expandedOrder = state.expandedOrder.filter((entry) => entry !== id);
            return {
                panels: { ...state.panels, [id]: 'closed' },
                expandedOrder,
                lastFocusedId: resolveNextFocusedId(expandedOrder, state.lastFocusedId),
            };
        });

        if (id === 'wallet') syncGlobalWalletOpen(false);
    },

    focusPanel: (id) => {
        const state = get();
        if (state.panels[id] !== 'expanded' || state.lastFocusedId === id) return;
        set({ lastFocusedId: id });
    },

    enforceViewportLimit: (viewportWidth) => {
        const maxPanels = resolveDockMaxPanels(viewportWidth);
        const current = get();
        if (current.expandedOrder.length <= maxPanels) return;

        // Keep the most recently clicked/focused expanded panel (or newest expanded as fallback).
        const preferred =
            current.lastFocusedId && current.expandedOrder.includes(current.lastFocusedId)
                ? current.lastFocusedId
                : current.expandedOrder.at(-1);

        const keptSet = new Set<DockPanelId>();
        if (preferred) keptSet.add(preferred);

        for (let i = current.expandedOrder.length - 1; i >= 0 && keptSet.size < maxPanels; i -= 1) {
            keptSet.add(current.expandedOrder[i]);
        }

        const nextOrder = current.expandedOrder.filter((entry) => keptSet.has(entry));
        const nextPanels = { ...current.panels };
        let evictedWallet = false;

        for (const entry of current.expandedOrder) {
            if (!keptSet.has(entry)) {
                nextPanels[entry] = 'minimized';
                if (entry === 'wallet') evictedWallet = true;
            }
        }

        set({
            panels: nextPanels,
            expandedOrder: nextOrder,
            lastFocusedId: resolveNextFocusedId(nextOrder, current.lastFocusedId),
        });

        if (evictedWallet) syncGlobalWalletOpen(false);
    },

    syncWalletOpen: (isOpen, viewportWidth) => {
        const current = get();
        if (isOpen) {
            if (current.panels.wallet === 'expanded' && current.expandedOrder.includes('wallet')) return;
            const width = readViewportWidth(viewportWidth);
            const maxPanels = resolveDockMaxPanels(width);
            set((state) => {
                const next = expandPanel(state, 'wallet', maxPanels, width);
                return {
                    panels: next.panels,
                    expandedOrder: next.expandedOrder,
                    lastFocusedId: 'wallet',
                };
            });
            return;
        }

        if (current.panels.wallet !== 'expanded') return;
        set((state) => {
            const expandedOrder = state.expandedOrder.filter((entry) => entry !== 'wallet');
            return {
                panels: { ...state.panels, wallet: 'minimized' },
                expandedOrder,
                lastFocusedId: resolveNextFocusedId(expandedOrder, state.lastFocusedId),
            };
        });
    },

    setWalletAttachDefault: (isDefault) => {
        if (get().walletAttachDefault === isDefault) return;
        set({ walletAttachDefault: isDefault, walletAttachOverride: null });
    },

    setWalletAttachMode: (mode) => {
        if (get().walletAttachOverride === mode) return;
        set({ walletAttachOverride: mode });
    },

    toggleWalletAttach: () => {
        const currentMode = resolveWalletAttachPreference(get());
        set({ walletAttachOverride: currentMode === 'attached' ? 'floating' : 'attached' });
    },

    setDockX: (dockX) => {
        if (get().dockX === dockX) return;
        set({ dockX });
    },

    setDockWidth: (dockWidth) => {
        if (get().dockWidth === dockWidth) return;
        set({ dockWidth });
    },

    setSidebarRight: (sidebarRight) => {
        if (get().sidebarRight === sidebarRight) return;
        set({ sidebarRight });
    },

    setIsDragging: (isDragging) => {
        if (get().isDragging === isDragging) return;
        set({ isDragging });
    },

    setSlotAvailable: (id, available) => {
        if (get().availableSlots[id] === available) return;
        set((state) => ({
            availableSlots: { ...state.availableSlots, [id]: available },
        }));
    },

    setChatBadge: (badge) => {
        const current = get().chatBadge;
        if (current.isStreaming === badge.isStreaming && current.hasUnreadReply === badge.hasUnreadReply) return;
        set({ chatBadge: badge });
    },

    setDmChip: (dmChip) => {
        const current = get().dmChip;
        if (current === dmChip) return;
        if (
            current &&
            dmChip?.label === current.label &&
            dmChip.name === current.name &&
            dmChip.avatarUrl === current.avatarUrl
        ) {
            return;
        }
        set({ dmChip });
    },

    setChatWarmUp: (chatWarmUp) => {
        if (get().chatWarmUp === chatWarmUp) return;
        set({ chatWarmUp });
    },
}));

export const useDockStore = createSelectors(useDockStoreBase);

/**
 * Keeps external `useGlobalState.fireflyWalletIsOpen` mutations (Swap, Portfolio, Perps,
 * Predictions, IframeBridge, ComposeModal) coordinated with the dock's multi-panel rules.
 */
export function connectWalletDockSync(): () => void {
    const sync = (isOpen: boolean) => {
        useDockStore.getState().syncWalletOpen(isOpen);
    };

    if (useGlobalState.getState().fireflyWalletIsOpen) {
        sync(true);
    }

    return useGlobalState.subscribe((state, prevState) => {
        if (state.fireflyWalletIsOpen === prevState.fireflyWalletIsOpen) return;
        sync(state.fireflyWalletIsOpen);
    });
}

export function resetDockStoreForTest() {
    useDockStoreBase.setState({
        panels: { ...INITIAL_PANELS },
        expandedOrder: [],
        lastFocusedId: null,
        walletAttachDefault: false,
        walletAttachOverride: null,
        dockX: null,
        dockWidth: 0,
        sidebarRight: 0,
        isDragging: false,
        availableSlots: { ...INITIAL_SLOTS },
        chatBadge: { ...INITIAL_CHAT_BADGE },
        dmChip: null,
        chatWarmUp: null,
    });
}
