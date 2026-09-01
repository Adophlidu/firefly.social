import { EMPTY_LIST } from '@dimensiondev/constants';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { createSelectors } from '#/helpers/createSelector.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PickedGif } from '#/types/gif.js';

const MAX_RECENT_GIFS = 20;

/** Recents are per account so switching profiles on a shared device does not leak picks. */
const ANONYMOUS_ACCOUNT_ID = 'anonymous';

const getCurrentAccountId = () => fireflySessionHolder.session?.profileId ?? ANONYMOUS_ACCOUNT_ID;

interface RecentGifsState {
    recentGifs: Record<string, PickedGif[]>;
    addRecentGif: (accountId: string, gif: PickedGif) => void;
}

const useStateStore = create<RecentGifsState, [['zustand/persist', unknown], ['zustand/immer', unknown]]>(
    persist(
        immer((set) => ({
            recentGifs: {},
            addRecentGif: (accountId, gif) =>
                set((state) => {
                    const existing = state.recentGifs[accountId] ?? [];
                    state.recentGifs[accountId] = [gif, ...existing.filter((x) => x.id !== gif.id)].slice(
                        0,
                        MAX_RECENT_GIFS,
                    );
                }),
        })),
        {
            name: 'firefly-recent-gifs',
            storage: createJSONStorage(() => localStorage),
        },
    ),
);

export const useRecentGifsStoreBase = createSelectors(useStateStore);

export function useRecentGifsStore() {
    const { recentGifs, addRecentGif } = useRecentGifsStoreBase();
    const accountId = getCurrentAccountId();

    return {
        recentGifs: recentGifs[accountId] ?? (EMPTY_LIST as PickedGif[]),
        addRecentGif: (gif: PickedGif) => addRecentGif(accountId, gif),
    };
}
