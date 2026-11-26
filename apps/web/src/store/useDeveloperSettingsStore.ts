import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { createSelectors } from '#/helpers/createSelector.js';

/** What shared lists render. `live` leaves query results alone. */
export type ListFixture = 'live' | 'empty' | 'error';

interface DeveloperSettingsState {
    developmentAPI: boolean;
    updateDevelopmentAPI: (value: boolean) => void;
    listFixture: ListFixture;
    updateListFixture: (value: ListFixture) => void;
}

const useDeveloperSettingsBase = create<
    DeveloperSettingsState,
    [['zustand/persist', unknown], ['zustand/immer', never]]
>(
    persist(
        immer((set) => ({
            developmentAPI: envs.external.NEXT_PUBLIC_FIREFLY_DEV_API === STATUS.Enabled,
            updateDevelopmentAPI: (value: boolean) =>
                set((state) => {
                    state.developmentAPI = value;
                }),
            listFixture: 'live',
            updateListFixture: (value: ListFixture) =>
                set((state) => {
                    state.listFixture = value;
                }),
        })),
        {
            name: 'developer-settings',
            partialize: (state) => ({
                developmentAPI: state.developmentAPI,
                listFixture: state.listFixture,
            }),
        },
    ),
);

export const useDeveloperSettingsState = createSelectors(useDeveloperSettingsBase);
