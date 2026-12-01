import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { createSelectors } from '#/helpers/createSelector.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';

/** The Take account choice meaning the Firefly Lens account. */
export const TAKE_ACCOUNT_FIREFLY_LENS = 'firefly-lens';

interface TakeAccountState {
    /** Per Firefly uid: `TAKE_ACCOUNT_FIREFLY_LENS`, or the profile id of one of the user's own Lens accounts. */
    byUid: Record<string, string>;
    setTakeAccount: (uid: string, account: string) => void;
}

const useTakeAccountStateBase = create<TakeAccountState, [['zustand/persist', unknown], ['zustand/immer', unknown]]>(
    persist(
        immer((set) => ({
            byUid: {},
            setTakeAccount: (uid, account) =>
                set((state) => {
                    state.byUid[uid] = account;
                }),
        })),
        {
            name: 'firefly-take-account',
            storage: createJSONStorage(() => localStorage),
        },
    ),
);

/** The Lens account the user last published a Take from, kept in this browser. */
export const useTakeAccountStore = createSelectors(useTakeAccountStateBase);

/**
 * Whether a new Take should publish from the user's own Lens account: only when
 * they picked it last time and it is still their current Lens account. Anything
 * else falls back to the Firefly Lens account.
 */
export function readTakeUsesOwnLens() {
    const uid = useFireflyProfileStore.getState().currentProfile?.profileId;
    if (!uid) return false;
    const choice = useTakeAccountStateBase.getState().byUid[uid];
    if (!choice || choice === TAKE_ACCOUNT_FIREFLY_LENS) return false;
    return useLensProfileStore.getState().currentProfile?.profileId === choice;
}
