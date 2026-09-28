import { atomWithStorage, createJSONStorage } from 'jotai/utils';

export interface ActivitySettings {
    /** Hide transactions under $0.1 (micro airdrops / spam dust). */
    hideMicrotransactions: boolean;
    /** Hide receive-only transfers from unknown senders (unusual activity). */
    hideUnusualActivities: boolean;
}

const STORAGE_KEY = 'firefly-wallet-activity-settings';

export const activitySettingsAtom = atomWithStorage<ActivitySettings>(
    STORAGE_KEY,
    {
        hideMicrotransactions: false,
        hideUnusualActivities: false,
    },
    typeof window !== 'undefined' ? createJSONStorage(() => window.localStorage) : undefined,
    {
        getOnInit: true,
    },
);

/** Dust threshold for "Hide microtransactions", in USD. */
export const MICRO_TRANSACTION_USD_THRESHOLD = 0.1;
