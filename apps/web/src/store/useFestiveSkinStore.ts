import { FESTIVE_SKIN_STORAGE_KEY, type FestiveSkinPreference } from '@dimensiondev/utils/festiveSkin';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { createSelectors } from '#/helpers/createSelector.js';

interface FestiveSkinState {
    /** `auto` follows the season, `off` is the visitor's opt-out. */
    preference: FestiveSkinPreference;
    /** Sound effects of the skin. Off until the visitor turns them on. */
    sound: boolean;
    setPreference: (preference: FestiveSkinPreference) => void;
    setSound: (sound: boolean) => void;
}

const useFestiveSkinStateBase = create<FestiveSkinState, [['zustand/persist', unknown], ['zustand/immer', unknown]]>(
    persist(
        immer((set) => ({
            preference: 'auto',
            sound: false,
            setPreference: (preference) => {
                set((state) => {
                    state.preference = preference;
                });
            },
            setSound: (sound) => {
                set((state) => {
                    state.sound = sound;
                });
            },
        })),
        {
            name: FESTIVE_SKIN_STORAGE_KEY,
            partialize: (state) => ({ preference: state.preference, sound: state.sound }),
        },
    ),
);

export const useFestiveSkinStore = createSelectors(useFestiveSkinStateBase);
