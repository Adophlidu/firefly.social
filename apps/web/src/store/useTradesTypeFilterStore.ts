import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { createSelectors } from '#/helpers/createSelector.js';

export enum TradesFilterNamespace {
    Profile = 'profile',
    Following = 'following',
    Discover = 'discover',
    Token = 'token',
}

/**
 * Trade type filter values. There is intentionally no `'all'`: selecting both
 * options, or neither, means "all" (see ProfileTransactions source derivation).
 */
export type TradesTypeFilterValue = 'token' | 'hyperliquid';

interface FilterState {
    types: Record<TradesFilterNamespace, TradesTypeFilterValue[]>;
    setTypes: (namespace: TradesFilterNamespace, types: TradesTypeFilterValue[]) => void;
}

const useStateStore = create<FilterState, [['zustand/persist', unknown], ['zustand/immer', unknown]]>(
    persist(
        immer((set) => ({
            types: {
                [TradesFilterNamespace.Profile]: [],
                [TradesFilterNamespace.Following]: [],
                [TradesFilterNamespace.Discover]: [],
                [TradesFilterNamespace.Token]: [],
            },
            setTypes: (namespace, types) =>
                set((state) => {
                    state.types[namespace] = types;
                }),
        })),
        {
            // bumped from 'firefly-trades-type-filter' (single value) → array shape
            name: 'firefly-trades-type-filter-v2',
            storage: createJSONStorage(() => sessionStorage),
        },
    ),
);

const useTradesTypeFilterStoreBase = createSelectors(useStateStore);

export function useTradesTypeFilterStore(namespace: TradesFilterNamespace) {
    const { types, setTypes } = useTradesTypeFilterStoreBase();
    return {
        // zustand persist shallow-merges, so a session saved before a namespace
        // existed rehydrates a `types` object lacking that key. Fall back to "all"
        // (empty) so a missing namespace safely reads as no filter applied.
        selectedTypes: types[namespace] ?? [],
        setTypes(values: TradesTypeFilterValue[]) {
            setTypes(namespace, values);
        },
    };
}
