'use client';

/**
 * PhoneApp state machine (docs/FLOWS.md "State Machine"). A single reducer drives
 * navigation, overlays, and transient UI (toast). It models the full flow set
 * (A–H) up front so each flow plugs in without reshaping state. Flows A, B, C
 * are wired today.
 */
import { createContext, type ReactNode, useContext, useEffect, useReducer } from 'react';

import type { BottomTab, Overlay, SubTab, TopTab } from '#/fixtures/phonePreview/shared.js';

/** Draft of a prediction order the user is about to place (Flow C2). */
export interface OrderDraft {
    marketId: string;
    question: string;
    topicEmoji: string;
    side: 'Yes' | 'No';
    priceCents: number;
    amountUsd: number;
}

/** Draft of a token swap the user is about to confirm (Flow B2 — swap sheet). */
export interface BuyDraft {
    tradeId: string;
    venue: string;
    pay: { symbol: string; color: string; balance: number; iconUrl?: string };
    receive: { symbol: string; color: string; iconUrl?: string };
    /** receive amount = pay amount × rate */
    rate: number;
}

export interface PhoneAppState {
    sharedPost: {
        text: string;
        kind: 'prediction' | 'swap';
        amountEdit: string;
        orderDraft: OrderDraft | null;
        buyDraft: BuyDraft | null;
    } | null;
    shareKind: 'prediction' | 'swap';
    bottomTab: BottomTab;
    topTab: TopTab;
    subTab: SubTab;
    overlay: Overlay;
    /** Predictions the user has placed in-session: marketId -> side. */
    placedOrders: Record<string, 'Yes' | 'No'>;
    orderDraft: OrderDraft | null;
    buyDraft: BuyDraft | null;
    /** Trades swapped in-session (shows a "Swapped ✓" badge). */
    swappedTrades: Record<string, true>;
    rewardsClaimed: boolean;
    /** Swap "Review" / order "Buy" / share "Post" is processing (button shows a spinner). */
    submitting: boolean;
    /** Text held while the compose Post button is spinning, before COMPLETE_PUBLISH. */
    pendingPostText: string | null;
    /** Flow C4: claim-proceeds is processing (button shows a spinner). */
    claiming: boolean;
    /** Post open in the detail page: a FLOW_A index, 'shared' for the
     *  just-published post, or null for none. */
    detailPostIndex: number | 'shared' | null;
    /** Whether the Polymarket-style prediction detail page is open. */
    predictionDetailOpen: boolean;
    /** Reward banner visibility (appears a beat after an order, exits on claim). */
    rewardBannerShown: boolean;
    /** Amount string edited via the built-in keypad in the swap/order sheets. */
    amountEdit: string;
    /** Transient success message; auto-dismisses. */
    toast: string | null;
    /** Bumps on each Swap sub-tab click so the feed can smooth-scroll to top. */
    swapScrollNonce: number;
}

export type PhoneAction =
    | { type: 'SET_BOTTOM_TAB'; tab: BottomTab }
    | { type: 'SET_TOP_TAB'; tab: TopTab }
    | { type: 'SET_SUB_TAB'; tab: SubTab }
    | { type: 'OPEN_OVERLAY'; overlay: Exclude<Overlay, null> }
    | { type: 'CLOSE_OVERLAY' }
    | { type: 'OPEN_ORDER'; draft: OrderDraft }
    | { type: 'CONFIRM_ORDER' }
    | { type: 'OPEN_BUY'; draft: BuyDraft }
    | { type: 'START_SUBMIT' }
    | { type: 'CONFIRM_SWAP' }
    | { type: 'OPEN_CLAIM_CONFIRM' }
    | { type: 'START_CLAIM' }
    | { type: 'CLAIM_DONE'; proceeds: number }
    | { type: 'OPEN_POST'; index: number }
    | { type: 'OPEN_PREDICTION_DETAIL' }
    | { type: 'CLOSE_PREDICTION_DETAIL' }
    | { type: 'SHOW_REWARD_BANNER' }
    | { type: 'KEYPAD'; key: string }
    | { type: 'SET_AMOUNT'; value: string }
    | { type: 'SHOW_TOAST'; message: string }
    | { type: 'CLEAR_TOAST' }
    | { type: 'OPEN_SHARE'; kind: 'prediction' | 'swap' }
    | { type: 'PUBLISH_POST'; text: string }
    | { type: 'COMPLETE_PUBLISH' }
    | { type: 'RESET' };

export function makeInitialState(overrides: Partial<PhoneAppState> = {}): PhoneAppState {
    return {
        sharedPost: null,
        shareKind: 'prediction',
        bottomTab: 'home',
        topTab: 'Discover',
        subTab: 'Posts',
        overlay: null,
        placedOrders: {},
        orderDraft: null,
        buyDraft: null,
        swappedTrades: {},
        rewardsClaimed: false,
        submitting: false,
        pendingPostText: null,
        claiming: false,
        detailPostIndex: null,
        predictionDetailOpen: false,
        rewardBannerShown: false,
        amountEdit: '',
        toast: null,
        swapScrollNonce: 0,
        ...overrides,
    };
}

function reducer(state: PhoneAppState, action: PhoneAction): PhoneAppState {
    switch (action.type) {
        case 'OPEN_SHARE':
            return { ...state, overlay: 'compose', shareKind: action.kind, submitting: false, pendingPostText: null };
        case 'PUBLISH_POST': {
            const text = action.text.trim();
            if (!text || state.submitting) return state;
            return { ...state, submitting: true, pendingPostText: text };
        }
        case 'COMPLETE_PUBLISH': {
            if (!state.pendingPostText) return state;
            return {
                ...state,
                overlay: 'postDetail',
                bottomTab: 'home',
                subTab: 'Posts',
                sharedPost: {
                    text: state.pendingPostText,
                    kind: state.shareKind,
                    amountEdit: state.amountEdit,
                    orderDraft: state.orderDraft,
                    buyDraft: state.buyDraft,
                },
                detailPostIndex: 'shared',
                toast: 'Posted to your timeline',
                submitting: false,
                pendingPostText: null,
            };
        }
        case 'SET_BOTTOM_TAB':
            return { ...state, bottomTab: action.tab, overlay: null };
        case 'SET_TOP_TAB':
            return { ...state, topTab: action.tab };
        case 'SET_SUB_TAB':
            return {
                ...state,
                subTab: action.tab,
                swapScrollNonce: action.tab === 'Swap' ? state.swapScrollNonce + 1 : state.swapScrollNonce,
            };
        case 'OPEN_OVERLAY':
            return { ...state, overlay: action.overlay };
        // Drafts are intentionally kept on close so the sheet can animate out
        // while still rendering its content; they're overwritten on next open
        // and fully cleared by RESET.
        case 'CLOSE_OVERLAY':
            return { ...state, overlay: null, submitting: false, pendingPostText: null };
        case 'OPEN_ORDER':
            return {
                ...state,
                overlay: 'orderConfirm',
                orderDraft: action.draft,
                amountEdit: '',
                submitting: false,
            };
        case 'START_SUBMIT':
            if (
                !Number.isFinite(Number(state.amountEdit)) ||
                Number(state.amountEdit) <= 0 ||
                Number(state.amountEdit) > (state.overlay === 'buySheet' ? (state.buyDraft?.pay.balance ?? 0) : 234.56)
            )
                return state;
            return { ...state, submitting: true };
        case 'CONFIRM_ORDER': {
            if (!state.orderDraft) return state;
            const { marketId, side } = state.orderDraft;
            return {
                ...state,
                overlay: 'orderResult',
                submitting: false,
                predictionDetailOpen: false, // land back on the feed (with the reward banner)
                placedOrders: { ...state.placedOrders, [marketId]: side },
            };
        }
        case 'OPEN_BUY':
            return { ...state, overlay: 'buySheet', buyDraft: action.draft, amountEdit: '', submitting: false };
        case 'CONFIRM_SWAP': {
            if (!state.buyDraft) return state;
            const { tradeId } = state.buyDraft;
            return {
                ...state,
                overlay: 'swapResult',
                submitting: false,
                swappedTrades: { ...state.swappedTrades, [tradeId]: true },
            };
        }
        case 'OPEN_CLAIM_CONFIRM':
            // open the modal and animate the reward banner out at the same time
            return { ...state, overlay: 'claimConfirm', claiming: false, rewardBannerShown: false };
        case 'START_CLAIM':
            return { ...state, claiming: true };
        case 'CLAIM_DONE':
            // No result page — close the modal and confirm with a toast.
            return {
                ...state,
                overlay: 'claimResult',
                claiming: false,
                rewardsClaimed: true,
                toast: `+$${action.proceeds.toFixed(2)} added to wallet ✓`,
            };
        case 'OPEN_POST':
            return { ...state, overlay: 'postDetail', detailPostIndex: action.index };
        case 'OPEN_PREDICTION_DETAIL':
            return { ...state, predictionDetailOpen: true };
        case 'CLOSE_PREDICTION_DETAIL':
            return { ...state, predictionDetailOpen: false };
        case 'SHOW_REWARD_BANNER':
            return { ...state, rewardBannerShown: true };
        case 'SET_AMOUNT':
            return { ...state, amountEdit: action.value };
        case 'KEYPAD': {
            let v = state.amountEdit;
            if (action.key === 'back') {
                v = v.slice(0, -1);
            } else if (action.key === '.') {
                if (!v.includes('.')) v = v === '' ? '0.' : `${v}.`;
            } else {
                // digit
                v = v === '0' ? action.key : v + action.key;
                if (v.replace('.', '').length > 7) v = state.amountEdit; // cap length
            }
            return { ...state, amountEdit: v };
        }
        case 'SHOW_TOAST':
            return { ...state, toast: action.message };
        case 'CLEAR_TOAST':
            return { ...state, toast: null };
        case 'RESET':
            // Clear transient flow state so a demo can replay from a clean slate.
            return {
                ...state,
                sharedPost: null,
                overlay: null,
                orderDraft: null,
                buyDraft: null,
                swappedTrades: {},
                placedOrders: {},
                rewardsClaimed: false,
                submitting: false,
                pendingPostText: null,
                claiming: false,
                detailPostIndex: null,
                predictionDetailOpen: false,
                rewardBannerShown: false,
                amountEdit: '',
                toast: null,
            };
        default:
            return state;
    }
}

interface PhoneAppContextValue {
    state: PhoneAppState;
    dispatch: React.Dispatch<PhoneAction>;
}

const PhoneAppContext = createContext<PhoneAppContextValue | null>(null);

export function PhoneAppProvider({ children, initial }: { children: ReactNode; initial?: Partial<PhoneAppState> }) {
    const [state, dispatch] = useReducer(reducer, initial, makeInitialState);

    // Auto-dismiss toast after a short beat (e.g. rewards claimed).
    useEffect(() => {
        if (!state.toast) return;
        const t = setTimeout(() => dispatch({ type: 'CLEAR_TOAST' }), 2200);
        return () => clearTimeout(t);
    }, [state.toast]);

    // Once an order is placed and we're back on the feed, reveal the reward
    // banner after a short beat (it enters with an animation).
    useEffect(() => {
        const hasOrder = Object.keys(state.placedOrders).length > 0;
        if (hasOrder && !state.rewardsClaimed && !state.rewardBannerShown && state.overlay === null) {
            const t = setTimeout(() => dispatch({ type: 'SHOW_REWARD_BANNER' }), 2400);
            return () => clearTimeout(t);
        }
        return undefined;
    }, [state.overlay, state.placedOrders, state.rewardsClaimed, state.rewardBannerShown]);

    // Swap/order success pages close after the confetti, returning to the feed
    // (the rewards banner is the claim entrance from there).
    useEffect(() => {
        if (state.overlay === 'orderResult') {
            const t = setTimeout(() => dispatch({ type: 'CLOSE_OVERLAY' }), 2600);
            return () => clearTimeout(t);
        }
        return undefined;
    }, [state.overlay]);

    // Swap "Review" / order "Buy" / share "Post" processes for a beat before advancing.
    useEffect(() => {
        if (!state.submitting) return;
        if (state.overlay === 'buySheet') {
            const t = setTimeout(() => dispatch({ type: 'CONFIRM_SWAP' }), 1100);
            return () => clearTimeout(t);
        }
        if (state.overlay === 'orderConfirm') {
            const t = setTimeout(() => dispatch({ type: 'CONFIRM_ORDER' }), 1100);
            return () => clearTimeout(t);
        }
        if (state.overlay === 'compose') {
            const t = setTimeout(() => dispatch({ type: 'COMPLETE_PUBLISH' }), 1100);
            return () => clearTimeout(t);
        }
        return undefined;
    }, [state.overlay, state.submitting]);

    const claimProceeds = predictionProceeds(state);

    // Claim proceeds are derived from the demo position.
    useEffect(() => {
        if (state.overlay === 'claimConfirm' && state.claiming) {
            const t = setTimeout(() => dispatch({ type: 'CLAIM_DONE', proceeds: claimProceeds }), 1300);
            return () => clearTimeout(t);
        }
        return undefined;
    }, [state.overlay, state.claiming, claimProceeds]);

    return <PhoneAppContext.Provider value={{ state, dispatch }}>{children}</PhoneAppContext.Provider>;
}

export function usePhoneApp(): PhoneAppContextValue {
    const ctx = useContext(PhoneAppContext);
    if (!ctx) throw new Error('usePhoneApp must be used within PhoneAppProvider');
    return ctx;
}

export function predictionProceeds(state: Pick<PhoneAppState, 'orderDraft' | 'amountEdit'>) {
    return state.orderDraft ? Number(state.amountEdit) / (state.orderDraft.priceCents / 100) : 0;
}
