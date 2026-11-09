import { EMPTY_LIST } from '@dimensiondev/constants';
import { Source } from '@dimensiondev/enums';
import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import type { FireflyIdentity, Profile } from '@dimensiondev/types/firefly';
import { ETH_ZERO_ADDRESS } from '@dimensiondev/web3/constants';
import { dividedBy } from '@dimensiondev/web3/numbers';
import { assign } from 'lodash-es';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

import { createSelectors } from '#/helpers/createSelector.js';
import type { FireflyTipsProfile } from '#/providers/types/Firefly.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { Token } from '#/providers/types/Transfer.js';

interface TipsBaseState {
    open: boolean;
    recipientList: FireflyTipsProfile[];
    recipient: FireflyTipsProfile | null;
    amount: string;
    latestCustomAmount: string;
    token: Token | null;
    handle: string | null;
    hash: string | null;
    pureWallet: boolean;
    socialProfiles: Profile[];
    isSending: boolean;
    hasError: boolean;
    error: Error | null;
    identity: FireflyIdentity;
    post: Post | null;
    selectedUsdtValue?: number;
}

interface TipsState extends TipsBaseState {
    // actions
    update: (state: Partial<TipsBaseState>) => void;
    reset: () => void;
}

function createInitialState(): TipsBaseState {
    return {
        open: false,
        recipient: null,
        amount: '',
        latestCustomAmount: '',
        token: null,
        recipientList: EMPTY_LIST,
        handle: null,
        hash: null,
        pureWallet: false,
        socialProfiles: EMPTY_LIST,
        isSending: false,
        error: null,
        hasError: false,
        identity: {
            id: ETH_ZERO_ADDRESS,
            source: Source.Wallet,
        },
        post: null,
        selectedUsdtValue: 5,
    };
}

const useTipsStoreBase = create<TipsState, [['zustand/immer', unknown]]>(
    immer((set, get) => ({
        ...createInitialState(),

        update: (nextState) =>
            set((state) => {
                assign(state, nextState);
            }),

        reset: () =>
            set((state) => {
                assign(state, createInitialState());
            }),
    })),
);

const useTipsStoreWithSelectors = createSelectors(useTipsStoreBase);

// Wrapper hook that adds computed values
export function useTipsStore() {
    const state = useTipsStoreWithSelectors();

    const computedTokenAmount = (() => {
        if (!state.token || state.amount) return state.amount;
        if (!state.token.price || !state.selectedUsdtValue) return state.amount;
        return dividedBy(state.selectedUsdtValue, state.token.price).toString();
    })();
    const tokenAmount = useDebouncedValue(computedTokenAmount, 400);

    return {
        ...state,
        computedTokenAmount,
        tokenAmount,
        showLoadingView: state.isSending && !state.hasError && !!state.hash,
        showFailedView: !state.isSending && state.hasError,
    };
}
