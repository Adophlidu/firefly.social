import type { GachaQuantity } from '@dimensiondev/renaiss/constants';
import type { CardPack, CardPackTier, GachaPullResult } from '@dimensiondev/renaiss/types';
import { create } from 'zustand';

export type GachaPullPhase =
    | 'idle'
    | 'ensuring-account'
    /** The wallet is being asked for the payment PIN; no overlay, so its panel stays visible. */
    | 'authorizing'
    | 'pulling'
    /** The outcome of a submitted pull is unknown; the activity feed is being polled for it. */
    | 'recovering'
    | 'rip-video'
    | 'result'
    | 'error';

export type GachaFlowPack = CardPack & { tiers?: CardPackTier[] };

interface GachaFlowState {
    phase: GachaPullPhase;
    /** Stream events received so far, capped at `quantity`; `quantity` once the result is in. */
    progress: number;
    result: GachaPullResult | null;
    error: unknown;
    /** The pack of the running (or last) pull; kept so "rip again" works after the pack page is gone. */
    pack: GachaFlowPack | null;
    quantity: GachaQuantity;
    accountAddress: string | null;
    /** Bumped on every start; async steps of an older run stop writing once it changed. */
    runId: number;
    /** The rip animation already ended (or was skipped) before the result arrived. */
    videoEnded: boolean;
    /** The overlay host is mounted; without it the result is revealed without the animation. */
    hostMounted: boolean;
    update: (patch: Partial<Omit<GachaFlowState, 'update' | 'reset'>>) => void;
    reset: () => void;
}

const INITIAL_STATE = {
    phase: 'idle' as GachaPullPhase,
    progress: 0,
    result: null,
    error: null,
    pack: null,
    quantity: 1 as GachaQuantity,
    accountAddress: null,
    videoEnded: false,
};

/**
 * The rip flow of the Cards pages, kept outside React so a pull that is already paid for keeps
 * going (animation, result modal) when the pack page unmounts. Driven by `hooks/cards/useGachaPullFlow.ts`
 * and rendered by `GachaFlowHost`.
 */
export const useGachaFlowStore = create<GachaFlowState>((set) => ({
    ...INITIAL_STATE,
    runId: 0,
    hostMounted: false,
    update: (patch) => set(patch),
    // `runId` keeps counting so a run started before the reset can never pass for a new one.
    reset: () => set(INITIAL_STATE),
}));

/** A pull is being set up, authorized, sent, recovered or animated: the quantity and the rip button are locked. */
export function isGachaFlowPulling(phase: GachaPullPhase) {
    return (
        phase === 'ensuring-account' ||
        phase === 'authorizing' ||
        phase === 'pulling' ||
        phase === 'recovering' ||
        phase === 'rip-video'
    );
}
