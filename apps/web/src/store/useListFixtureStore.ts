import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { createSelectors } from '#/helpers/createSelector.js';

/** What shared lists render. `live` leaves query results alone. */
export type ListFixture = 'live' | 'empty' | 'error';

interface ListFixtureState {
    listFixture: ListFixture;
    updateListFixture: (value: ListFixture) => void;
}

type ListFixtureStore = ReturnType<typeof createListFixtureStore>;

function createListFixtureStore() {
    return createSelectors(
        create<ListFixtureState, [['zustand/persist', unknown], ['zustand/immer', never]]>(
            persist(
                immer((set) => ({
                    listFixture: 'live',
                    updateListFixture: (value: ListFixture) =>
                        set((state) => {
                            state.listFixture = value;
                        }),
                })),
                { name: 'developer-list-fixture' },
            ),
        ),
    );
}

let listFixtureStore: ListFixtureStore | undefined;

/** Created on first use, so a production page that never calls it does not touch storage. */
export function getListFixtureStore() {
    listFixtureStore ??= createListFixtureStore();
    return listFixtureStore;
}
