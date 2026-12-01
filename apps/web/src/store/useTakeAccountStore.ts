import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { createSelectors } from '#/helpers/createSelector.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';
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
 * Whether a Take or Take reply should publish from the user's own Lens account
 * rather than the Firefly Lens account: when they picked it last time and it is
 * still their current Lens account, or when they have no Firefly Lens account
 * but do have a Lens account of their own. Otherwise the Firefly Lens account.
 */
export function readTakeUsesOwnLens() {
    const lensProfileId = useLensProfileStore.getState().currentProfile?.profileId;
    if (!lensProfileId) return false;
    if (!useFireflyLensProfileStore.getState().currentProfile) return true;

    const uid = useFireflyProfileStore.getState().currentProfile?.profileId;
    if (!uid) return false;
    return useTakeAccountStateBase.getState().byUid[uid] === lensProfileId;
}
