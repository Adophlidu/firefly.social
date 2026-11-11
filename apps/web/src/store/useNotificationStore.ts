import type { SORTED_NOTIFICATION_TABS } from '@dimensiondev/constants/computed';
import type { NotificationType } from '@dimensiondev/enums';
import { NotificationTab as Tab } from '@dimensiondev/enums';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { createSelectors } from '#/helpers/createSelector.js';

type NotificationTab = (typeof SORTED_NOTIFICATION_TABS)[number];

type NotificationState = Record<
    NotificationTab,
    {
        types: NotificationType[];
        enableQualityFilter: boolean;
    }
> & {
    setEnableQualityFilter: (tab: NotificationTab, enabled: boolean) => void;
    setTypes: (tab: NotificationTab, types: NotificationType[]) => void;
};

const createDefaultTab = () => ({
    types: [] as NotificationType[],
    enableQualityFilter: true,
});

const useNotificationStateBase = create<NotificationState, [['zustand/persist', unknown], ['zustand/immer', unknown]]>(
    persist(
        immer((set) => ({
            [Tab.All]: createDefaultTab(),
            [Tab.Me]: createDefaultTab(),
            [Tab.Reactions]: createDefaultTab(),
            [Tab.Firefly]: createDefaultTab(),
            [Tab.Trades]: createDefaultTab(),
            [Tab.Lens]: createDefaultTab(),
            [Tab.Farcaster]: createDefaultTab(),
            setTypes: (tab, types) => {
                set((state) => {
                    state[tab].types = types;
                });
            },
            setEnableQualityFilter: (tab, enabled) => {
                set((state) => {
                    state[tab].enableQualityFilter = enabled;
                });
            },
        })),
        {
            name: 'firefly-notification',
            storage: createJSONStorage(() => localStorage),
            version: 2,
            migrate(persisted) {
                if (!persisted || typeof persisted !== 'object') return {} as NotificationState;

                const old = persisted as Record<string, { types?: NotificationType[]; enableQualityFilter?: boolean }>;
                const read = (key: string | undefined) => ({
                    types: (key ? old[key]?.types : undefined) ?? [],
                    enableQualityFilter: (key ? old[key]?.enableQualityFilter : undefined) ?? true,
                });

                // Pre-round-1 storage was keyed by NotificationSource; the old
                // All entry wins because it carried the merged-list filter state.
                const isPreV1 = Tab.All in old === false && 'mentions' in old === false;
                if (isPreV1) {
                    const oldAll = 'Notifications' in old ? 'Notifications' : 'Twitter' in old ? 'Twitter' : 'Bsky';
                    return {
                        [Tab.All]: read(oldAll),
                        [Tab.Me]: read(undefined),
                        [Tab.Reactions]: read(undefined),
                        [Tab.Firefly]: read(undefined),
                        [Tab.Trades]: read(undefined),
                        [Tab.Lens]: read('Lens'),
                        [Tab.Farcaster]: read('Farcaster'),
                    } as NotificationState;
                }

                // v1 used the old behavior-tab segments, which map onto the
                // closest new tab. Stored filter types are kept as-is: types the
                // new tab cannot show are ignored by its filter options.
                return {
                    [Tab.All]: read(Tab.All),
                    [Tab.Me]: read('mentions'),
                    [Tab.Reactions]: read('interactions'),
                    [Tab.Firefly]: read('system-alerts'),
                    [Tab.Trades]: read(undefined),
                    [Tab.Lens]: read(Tab.Lens),
                    [Tab.Farcaster]: read(Tab.Farcaster),
                } as NotificationState;
            },
        },
    ),
);

export const useNotificationStateStore = createSelectors(useNotificationStateBase);
