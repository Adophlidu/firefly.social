import { FEATURE_FLAGS } from '#/constants/featureFlags.js';

const STORAGE_KEY = 'firefly:perps:layout';

const INFO_TABS = ['favorites', 'markets', 'trades', 'takes', 'leaderboard'] as const;

export type PerpsInfoTab = (typeof INFO_TABS)[number];

/** What a trader arranged on the perps terminal; an absent field falls back to the page's default. */
export interface PerpsLayoutPreferences {
    infoPanelOpen?: boolean;
    infoTab?: PerpsInfoTab;
    orderBookOpen?: boolean;
    /** The order panel (the wallet drawer) opens with the terminal on wide screens until it is closed there. */
    orderPanelClosed?: boolean;
}

type PreferenceStorage = Pick<Storage, 'getItem' | 'setItem'>;

function getStorage(): PreferenceStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        // Storage is blocked (private mode, embedded contexts).
        return undefined;
    }
}

function pickBoolean(value: unknown) {
    return typeof value === 'boolean' ? value : undefined;
}

export function readPerpsLayoutPreferences(storage = getStorage()): PerpsLayoutPreferences {
    try {
        const parsed: unknown = JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null');
        if (!parsed || typeof parsed !== 'object') return {};
        const saved = parsed as Record<string, unknown>;
        const infoTab = INFO_TABS.find((tab) => tab === saved.infoTab);
        return {
            infoPanelOpen: pickBoolean(saved.infoPanelOpen),
            // A saved Takes tab is not restored while the feature is off.
            infoTab: infoTab === 'takes' && !FEATURE_FLAGS.takes ? undefined : infoTab,
            orderBookOpen: pickBoolean(saved.orderBookOpen),
            orderPanelClosed: pickBoolean(saved.orderPanelClosed),
        };
    } catch {
        return {};
    }
}

export function writePerpsLayoutPreferences(patch: PerpsLayoutPreferences, storage = getStorage()) {
    try {
        storage?.setItem(STORAGE_KEY, JSON.stringify({ ...readPerpsLayoutPreferences(storage), ...patch }));
    } catch {
        // Ignore storage failures: the layout still works, it is only not remembered.
    }
}
