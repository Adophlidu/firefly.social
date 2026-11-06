import type { LocalCurrencyType } from '@dimensiondev/ui/PriceChartCard';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { createSelectors } from '#/helpers/createSelector.js';

/** 'auto' derives the currency from the UI language; anything else forces it. */
export type DisplayCurrencyPreference = 'auto' | LocalCurrencyType;

interface DisplayCurrencyState {
    currency: DisplayCurrencyPreference;
    setDisplayCurrency: (currency: DisplayCurrencyPreference) => void;
}

const useDisplayCurrencyStateBase = create<
    DisplayCurrencyState,
    [['zustand/persist', unknown], ['zustand/immer', unknown]]
>(
    persist(
        immer((set) => ({
            currency: 'auto',
            setDisplayCurrency: (currency) => {
                set((state) => {
                    state.currency = currency;
                });
            },
        })),
        {
            name: 'display-currency',
        },
    ),
);

export const useDisplayCurrencyStore = createSelectors(useDisplayCurrencyStateBase);
