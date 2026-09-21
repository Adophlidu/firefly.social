import type { SORTED_NOTIFICATION_TABS } from '@dimensiondev/constants/computed';
import type { NotificationType } from '@dimensiondev/enums';
import { NotificationTab as Tab, Source } from '@dimensiondev/enums';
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
            [Tab.SystemAlerts]: createDefaultTab(),
            [Tab.Mentions]: createDefaultTab(),
            [Tab.Interactions]: createDefaultTab(),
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
            version: 1,
            migrate(persisted) {
                if (!persisted || typeof persisted !== 'object') return {} as NotificationState;

                // Old shape was keyed by NotificationSource (Notifications/Twitter/Bsky/Lens/Farcaster);
                // the Twitter/Bsky/Notifications keys all become the merged All tab, with the old
                // All entry winning because it carried the merged-list filter state.
                const old = persisted as Record<string, { types?: NotificationType[]; enableQualityFilter?: boolean }>;
                const read = (key: string | undefined) => ({
                    types: (key ? old[key]?.types : undefined) ?? [],
                    enableQualityFilter: (key ? old[key]?.enableQualityFilter : undefined) ?? true,
                });

                const oldAll =
                    Source.Notifications in old
                        ? Source.Notifications
                        : Source.Twitter in old
                          ? Source.Twitter
                          : Source.Bsky;
                return {
                    [Tab.All]: read(oldAll),
                    [Tab.SystemAlerts]: read(undefined),
                    [Tab.Mentions]: read(undefined),
                    [Tab.Interactions]: read(undefined),
                    [Tab.Lens]: read(Source.Lens),
                    [Tab.Farcaster]: read(Source.Farcaster),
                } as NotificationState;
            },
        },
    ),
);

export const useNotificationStateStore = createSelectors(useNotificationStateBase);
