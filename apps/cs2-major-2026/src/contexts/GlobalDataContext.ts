import { createContext } from 'react';

import type { CampaignActivityStatus } from '#/services/activity/types.js';

export interface GlobalDataContextType {
    /** Polymarket proxy address; null when logged out / unavailable. */
    polymarketAddress: string | null;
    /** Numeric id of the `cs2` activity row; null until `/v1/activity/info` resolves. */
    activityId: number | null;
    /** Derived activity status — drives the hero CTA states. */
    activityStatus: CampaignActivityStatus;
    /** ISO start time — countdown target while status is "not_started". */
    activityStartsAt: string | null;
    /** ISO end time — countdown target while status is "active" or "ended". */
    activityEndsAt: string | null;
    /** True once `/v1/activity/info` returned a row or failed; until then the times are fallbacks. */
    activityInfoResolved: boolean;
    /** True while the login token + Polymarket account chain is in flight. */
    isAccountResolving: boolean;
}

export const GlobalDataContext = createContext<GlobalDataContextType>({
    polymarketAddress: null,
    activityId: null,
    activityStatus: 'not_started',
    activityStartsAt: null,
    activityEndsAt: null,
    activityInfoResolved: false,
    isAccountResolving: false,
});
