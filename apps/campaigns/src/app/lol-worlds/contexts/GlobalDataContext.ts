import { createContext } from 'react';

import type { LolActivityStatus } from '#/app/lol-worlds/services/activity/types.js';

export interface GlobalDataContextType {
    /** Polymarket proxy address; null when logged out / unavailable. */
    polymarketAddress: string | null;
    /** Derived activity status — drives the hero CTA states. */
    activityStatus: LolActivityStatus;
    /** ISO start time — countdown target while status is "not_started". */
    activityStartsAt: string | null;
    /** ISO end time — countdown target while status is "active" or "ended". */
    activityEndsAt: string | null;
    /** Signup deposit bounds from `/v1/lol-worlds/deposit-rules`; null until loaded (constants apply). */
    minDepositUsd: number | null;
    maxDepositUsd: number | null;
    stepDepositUsd: number | null;
    isActivityLoading: boolean;
    /**
     * True only once `/v1/activity/info` has actually returned a row — covers both
     * the initial load and a hard failure. While false, the activity times are the
     * stale static fallbacks, so the countdown shows a skeleton instead of a
     * misleading number.
     */
    activityInfoResolved: boolean;
    /**
     * True while the login token + Polymarket account chain is genuinely in
     * flight (so the proxy address can't be read yet).
     */
    isAccountResolving: boolean;
}

export const GlobalDataContext = createContext<GlobalDataContextType>({
    polymarketAddress: null,
    activityStatus: 'active',
    activityStartsAt: null,
    activityEndsAt: null,
    minDepositUsd: null,
    maxDepositUsd: null,
    stepDepositUsd: null,
    isActivityLoading: false,
    activityInfoResolved: false,
    isAccountResolving: false,
});
