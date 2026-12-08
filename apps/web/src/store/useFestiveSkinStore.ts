import { FESTIVE_SKIN_STORAGE_KEY, type FestiveSkinPreference } from '@dimensiondev/utils/festiveSkin';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { createSelectors } from '#/helpers/createSelector.js';

interface FestiveSkinState {
    /** `auto` is on (the default), `off` is the visitor's opt-out. */
    preference: FestiveSkinPreference;
    setPreference: (preference: FestiveSkinPreference) => void;
}

const useFestiveSkinStateBase = create<FestiveSkinState, [['zustand/persist', unknown], ['zustand/immer', unknown]]>(
    persist(
        immer((set) => ({
            preference: 'auto',
            setPreference: (preference) => {
                set((state) => {
                    state.preference = preference;
                });
            },
        })),
        {
            name: FESTIVE_SKIN_STORAGE_KEY,
            partialize: (state) => ({ preference: state.preference }),
        },
    ),
);

export const useFestiveSkinStore = createSelectors(useFestiveSkinStateBase);
