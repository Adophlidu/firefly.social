import { createContext } from 'react';

import type { CampaignActivityStatus } from '#/app/cs2/services/cs2Major/index.js';

export interface GlobalDataContextType {
    /** Polymarket proxy address; null when logged out / unavailable. */
    polymarketAddress: string | null;
    /** Derived activity status — drives the hero CTA states. */
    activityStatus: CampaignActivityStatus;
    /** ISO end of the whole campaign — the countdown target; null until state resolves. */
    activityEndsAt: string | null;
    /** True until the first `/v1/cs2-major/state` answer; the hero shows a skeleton meanwhile. */
    activityStatusLoading: boolean;
    /** True once `/v1/cs2-major/state` answered (or failed) for the current login. */
    activityStateResolved: boolean;
    /** Whether the signed-in user has joined; false while unknown or signed out. */
    joined: boolean;
    /** True while the login token + Polymarket account chain is in flight. */
    isAccountResolving: boolean;
}

export const GlobalDataContext = createContext<GlobalDataContextType>({
    polymarketAddress: null,
    activityStatus: 'not_started',
    activityEndsAt: null,
    activityStatusLoading: true,
    activityStateResolved: false,
    joined: false,
    isAccountResolving: false,
});
