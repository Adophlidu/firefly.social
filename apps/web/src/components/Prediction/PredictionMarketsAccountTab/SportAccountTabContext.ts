'use client';

import { createContext, type ReactNode, useContext } from 'react';

import type { MarketsAccountTabType } from '#/providers/prediction/polymarket/constants.js';

/**
 * Bridges the account data owned by `PredictionMarketsAccountTab` down to
 * `SportMarketsSection`, so the sport tab bar can append Positions / Open Orders and render
 * their content. The active tab itself lives in the URL (`?tab=…`), so this context carries
 * only data + a telemetry hook, not tab state.
 *
 * Provided only on the sport surface (when the shell receives `marketsContent`).
 */
export interface SportAccountTabApi {
    /** Whether Positions / Open Orders should appear (user has positions or open orders). */
    hasAccountData: boolean;
    /** Pre-built positions view (ssr:false dynamic). Rendered when ?tab=positions. */
    positionsNode: ReactNode;
    /** Pre-built open-orders view (ssr:false dynamic). Rendered when ?tab=orders. */
    ordersNode: ReactNode;
    /** Fire telemetry when the user picks Positions or Open Orders. */
    onAccountTabSelect: (tab: MarketsAccountTabType.Positions | MarketsAccountTabType.Orders) => void;
}

export const SportAccountTabContext = createContext<SportAccountTabApi | null>(null);

/** Read the sport account-tab API, or null when rendered outside the sport surface. */
export function useSportAccountTab(): SportAccountTabApi | null {
    return useContext(SportAccountTabContext);
}
