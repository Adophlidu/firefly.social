import { EMPTY_LIST } from '@dimensiondev/constants';
import { createPerpsClient } from '@dimensiondev/perps-core';
import type { PerpsAddress } from '@dimensiondev/perps-react';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import urlcat from 'urlcat';

import {
    adaptUserFillsToPerpsActivities,
    type HyperliquidUserFill,
} from '#/providers/firefly/perps/adaptUserFillsToPerpsActivities.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PerpsActivityTimeline } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/**
 * Best-effort Hyperliquid source for addresses the backend timeline has not ingested.
 * Pages are small `userFillsByTime` windows instead of one full-history `userFills`
 * dump: the first page covers the last week, each next page the week before it, and an
 * empty window doubles its length so quiet accounts still reach their oldest trades in
 * a handful of requests. Each address is one call per window (the endpoint takes a
 * single user); a failing address is skipped rather than failing the whole fallback,
 * which would only turn an already empty timeline into an error state.
 */

/** Opaque cursor of a fallback page: `<window end ms>:<window length ms>`. */
const HYPERLIQUID_CURSOR_PREFIX = 'hyperliquid:';
const FIRST_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
/** Hyperliquid has traded since 2023; nothing older than this can come back. */
const MAX_LOOKBACK_MS = 3 * 365 * 24 * 60 * 60 * 1000;

interface HyperliquidWindow {
    endMs: number;
    windowMs: number;
}

/** `undefined` = not our cursor (first page or a backend cursor), `null` = corrupt. */
function parseHyperliquidCursor(id: string | undefined): HyperliquidWindow | null | undefined {
    if (!id?.startsWith(HYPERLIQUID_CURSOR_PREFIX)) return undefined;
    const [endMs, windowMs] = id.slice(HYPERLIQUID_CURSOR_PREFIX.length).split(':').map(Number);
    if (!Number.isSafeInteger(endMs) || !Number.isSafeInteger(windowMs) || endMs <= 0 || windowMs <= 0) return null;
    return { endMs, windowMs };
}

async function getPerpsActivitiesFromHyperliquid(
    addresses: string[],
    coin: string | undefined,
    window: HyperliquidWindow,
    now: number,
) {
    const client = createPerpsClient();
    try {
        const startTime = Math.max(0, window.endMs - window.windowMs);
        const pages = await Promise.all(
            addresses.map(async (address) => {
                try {
                    return await client.info.userFillsByTime({
                        user: address as PerpsAddress,
                        startTime,
                        endTime: window.endMs,
                        aggregateByTime: true,
                    });
                } catch {
                    return null;
                }
            }),
        );
        // endTime is inclusive, so the boundary fill already came back with the
        // previous page; keep only strictly older fills.
        const activities = pages.flatMap((fills, index) =>
            fills
                ? adaptUserFillsToPerpsActivities(
                      fills.filter((fill) => fill.time < window.endMs) as HyperliquidUserFill[],
                      addresses[index],
                  )
                : [],
        );
        const found = activities.length > 0;
        const coinKey = coin?.trim().toLowerCase();
        const nextWindow: HyperliquidWindow | null =
            window.endMs - window.windowMs > now - MAX_LOOKBACK_MS
                ? {
                      endMs: window.endMs - window.windowMs,
                      windowMs: found ? window.windowMs : window.windowMs * 2,
                  }
                : null;
        return {
            activities: coinKey ? activities.filter((item) => item.coin.toLowerCase() === coinKey) : activities,
            nextWindow,
        };
    } finally {
        void client.close();
    }
}

export async function getPerpsTimelineByAddress(
    address: string | string[],
    coin: string | undefined,
    indicator?: PageIndicator,
    size = 25,
    signal?: AbortSignal,
) {
    const walletAddresses = Array.isArray(address) ? address : [address];
    const addresses = walletAddresses.filter((value) => isValidAddressEthereum(value));
    const continuation = parseHyperliquidCursor(indicator?.id);

    // A corrupt cursor ends the list instead of throwing mid-pagination.
    if (continuation === null) return createPageable(EMPTY_LIST, createIndicator(indicator));

    if (!continuation) {
        const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/user/timeline/perps');
        const response = await fireflySessionHolder.fetch<PerpsActivityTimeline>(url, {
            method: 'POST',
            signal,
            body: JSON.stringify({
                walletAddresses,
                coin,
                size,
                cursor: indicator?.id,
            }),
        });

        const data = resolveFireflyResponseData(response);

        // The backend timeline only covers addresses its ETL ingested. When even the
        // first page is empty, page the address straight from Hyperliquid so
        // un-ingested wallets still get a timeline (without leverage, likes or profile
        // enrichment — Hyperliquid no longer returns leverage with fills and knows
        // nothing about reactions).
        if (!data?.result?.length && !indicator?.id && addresses.length && !signal?.aborted) {
            const now = Date.now();
            const { activities, nextWindow } = await getPerpsActivitiesFromHyperliquid(
                addresses,
                coin,
                { endMs: now, windowMs: FIRST_WINDOW_MS },
                now,
            );
            return createPageable(
                activities,
                createIndicator(indicator),
                nextWindow
                    ? createNextIndicator(
                          indicator,
                          `${HYPERLIQUID_CURSOR_PREFIX}${nextWindow.endMs}:${nextWindow.windowMs}`,
                      )
                    : undefined,
            );
        }

        return createPageable(
            data?.result || EMPTY_LIST,
            createIndicator(indicator),
            data?.cursor ? createNextIndicator(indicator, data.cursor) : undefined,
        );
    }

    // Continuation pages are entirely ours; the backend never sees our cursor.
    const now = Date.now();
    const { activities, nextWindow } = await getPerpsActivitiesFromHyperliquid(addresses, coin, continuation, now);
    return createPageable(
        activities,
        createIndicator(indicator),
        nextWindow
            ? createNextIndicator(indicator, `${HYPERLIQUID_CURSOR_PREFIX}${nextWindow.endMs}:${nextWindow.windowMs}`)
            : undefined,
    );
}
