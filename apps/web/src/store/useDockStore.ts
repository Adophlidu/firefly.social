import { create } from 'zustand';

import { createSelectors } from '#/helpers/createSelector.js';
import { type DockCompanionId, type DockCompanionState, resolveDockColumns } from '#/helpers/resolveDockLayout.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

interface DockState {
    companions: Record<DockCompanionId, DockCompanionState>;
    /** Open companions in column order; the first one sits nearest the right edge (or the open wallet). */
    order: DockCompanionId[];
    /** Expand the companion; a new or possibly hidden one comes to the front. */
    open: (id: DockCompanionId) => void;
    minimize: (id: DockCompanionId) => void;
    /** Expand a minimized companion (same ordering rule as `open`); a closed one stays closed. */
    restore: (id: DockCompanionId) => void;
    close: (id: DockCompanionId) => void;
    /**
     * Closed companions that keep a launcher in the stack anyway (the persistent Firefly AI
     * launcher); `resolveDockLayout` stacks them like minimized ones. Set by the companion's host.
     */
    idleLaunchers: DockCompanionId[];
    setIdleLauncher: (id: DockCompanionId, shown: boolean) => void;
}

/**
 * With a single column the companion takes the wallet's own slot, so bringing one up closes the
 * wallet (it would hide underneath otherwise). With two or more there is room for both.
 */
function makeRoomForCompanion() {
    if (resolveDockColumns(document.documentElement.clientWidth) > 1) return;
    const { fireflyWalletIsOpen, updateFireflyWalletIsOpen } = useGlobalState.getState();
    if (fireflyWalletIsOpen) updateFireflyWalletIsOpen(false);
}

/**
 * Windows keep their columns while there is room: a companion that already holds a visible column
 * stays there, and a new one takes the next free column to the left. Only when the columns are
 * used up does the focused companion move to the front (nearest the right edge), turning the
 * oldest into a launcher.
 */
function focus(order: DockCompanionId[], id: DockCompanionId) {
    const index = order.indexOf(id);
    // The wallet takes column 0 only while it is open (see `resolveDockLayout`).
    const walletColumns = useGlobalState.getState().fireflyWalletIsOpen ? 1 : 0;
    const visibleCompanions = Math.max(1, resolveDockColumns(document.documentElement.clientWidth) - walletColumns);
    if (index !== -1 && index < visibleCompanions) return order;
    const others = order.filter((entry) => entry !== id);
    return others.length < visibleCompanions ? [...others, id] : [id, ...others];
}

/**
 * Companion windows docked in the bottom-right corner beside the Firefly Wallet drawer (see `resolveDockLayout`).
 * In-memory on purpose: a refresh starts with every window closed.
 */
const useDockStoreBase = create<DockState>((set, get) => ({
    companions: { dm: 'closed', chat: 'closed' },
    order: [],
    open: (id) => {
        makeRoomForCompanion();
        set((state) => ({
            companions: { ...state.companions, [id]: 'expanded' },
            order: focus(state.order, id),
        }));
    },
    minimize: (id) => {
        if (get().companions[id] !== 'expanded') return;
        set((state) => ({ companions: { ...state.companions, [id]: 'minimized' } }));
    },
    restore: (id) => {
        if (get().companions[id] !== 'minimized') return;
        makeRoomForCompanion();
        set((state) => ({
            companions: { ...state.companions, [id]: 'expanded' },
            order: focus(state.order, id),
        }));
    },
    close: (id) => {
        if (get().companions[id] === 'closed') return;
        set((state) => ({
            companions: { ...state.companions, [id]: 'closed' },
            order: state.order.filter((entry) => entry !== id),
        }));
    },
    idleLaunchers: [],
    setIdleLauncher: (id, shown) => {
        if (get().idleLaunchers.includes(id) === shown) return;
        set((state) => ({
            idleLaunchers: shown ? [...state.idleLaunchers, id] : state.idleLaunchers.filter((entry) => entry !== id),
        }));
    },
}));

export const useDockStore = createSelectors(useDockStoreBase);
