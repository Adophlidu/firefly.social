import { EMPTY_LIST } from '@dimensiondev/constants';
import { type Locale, PredictionPlatform } from '@dimensiondev/enums';
import type { Response } from '@dimensiondev/types/firefly';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';
import { formatUnits } from 'viem';

import { type FireflyPolymarketActivity, formatPolymarketFromFirefly } from '#/helpers/formatPolymarketFromFirefly.js';
import { resolvePolymarketLocale } from '#/helpers/prediction/resolvePolymarketLocale.js';
import { getProfile } from '#/providers/firefly/prediction/getProfile.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/** A `trade` entry of GET /v2/polymarket/user/activity; amounts are 6-decimal integer strings. */
interface PolymarketUserActivityTradeDto {
    side: string;
    conditionId: string;
    size: string;
    usdcSize: string;
    price: string;
    asset: string;
    outcome: string;
    outcomeIndex: number;
    title: string;
    slug: string;
    icon: string;
    eventSlug: string;
}

/** One fund-flow entry; only `type: 'trade'` carries a `trade` object. */
interface PolymarketUserActivityItemDto {
    proxyWallet: string;
    timestamp: number;
    transactionHash: string;
    type: string;
    trade?: PolymarketUserActivityTradeDto;
    /** Viewer-scoped engagement state; absent until the backend enriches this endpoint (v1 timeline parity). */
    is_like?: boolean;
    like_count?: number;
    has_bookmarked?: boolean;
}

interface PolymarketUserActivityResponseDto {
    result: PolymarketUserActivityItemDto[];
    cursor?: string | null;
}

interface Options {
    /** The EOA the profile page shows; used for the row identity, like the v1 timeline items. */
    owner: string;
    proxyWallet: string;
    indicator?: PageIndicator;
    locale?: Locale;
    signal?: AbortSignal;
}

function decimalFromMicro(value: string | undefined): string {
    if (!value) return '0';

    try {
        return formatUnits(BigInt(value), 6);
    } catch {
        return '0';
    }
}

function toBetsActivity(item: PolymarketUserActivityItemDto, owner: string): FireflyPolymarketActivity | null {
    const trade = item.trade;
    if (item.type !== 'trade' || !trade) return null;
    return {
        platform: PredictionPlatform.Polymarket,
        owner,
        wallet: owner,
        proxyWallet: item.proxyWallet,
        timestamp: item.timestamp,
        transactionHash: item.transactionHash,
        side: trade.side as BetsActivity['side'],
        conditionId: trade.conditionId,
        asset: trade.asset,
        outcome: trade.outcome,
        outcomeIndex: trade.outcomeIndex,
        title: trade.title,
        price: trade.price,
        size: decimalFromMicro(trade.size),
        usdcSize: decimalFromMicro(trade.usdcSize),
        image: trade.icon,
        icon: trade.icon,
        topicId: trade.eventSlug,
        slug: trade.slug,
        is_like: item.is_like,
        like_count: item.like_count,
        has_bookmarked: item.has_bookmarked,
    };
}

/**
 * A wallet's Polymarket trades, straight from the Polymarket data API through the Firefly BFF.
 * Unlike POST /v1/user/timeline/bets it also covers campaign trades (e.g. CS2 Major) whose
 * orders never reach the legacy orders pipeline. The endpoint only accepts the proxy wallet.
 *
 * The feed mixes trades with deposits, withdrawals, claims and rewards; pages keep fetching
 * until they hold PAGE_TARGET trades, so an account with a run of fund-flow entries still
 * gets a full page (and never a false "no results" on its first one).
 */
const PAGE_TARGET = 20;
const MAX_PAGE_REQUESTS = 5;

export async function getPolymarketUserActivity({ owner, proxyWallet, indicator, locale, signal }: Options) {
    const baseUrl = urlcat(settings.FIREFLY_ROOT_URL, '/v2/polymarket/user/activity', {
        proxy_wallet: proxyWallet,
        ...(locale ? { locale: resolvePolymarketLocale(locale) } : {}),
    });

    const activities: Array<ReturnType<typeof formatPolymarketFromFirefly>> = [];
    let cursor = indicator?.id;
    let nextCursor: string | undefined;

    for (let request = 0; request < MAX_PAGE_REQUESTS; request += 1) {
        const url = cursor ? urlcat(baseUrl, { cursor }) : baseUrl;
        const response = await fireflySessionHolder.fetch<Response<PolymarketUserActivityResponseDto>>(url, { signal });
        const data = resolveFireflyResponseData(response);

        for (const item of data?.result || EMPTY_LIST) {
            const activity = toBetsActivity(item, owner);
            if (activity) activities.push(formatPolymarketFromFirefly(activity));
        }

        nextCursor = data?.cursor || undefined;
        if (!nextCursor || activities.length >= PAGE_TARGET) break;
        cursor = nextCursor;
    }

    return createPageable(
        activities,
        createIndicator(indicator),
        nextCursor ? createNextIndicator(indicator, nextCursor) : undefined,
    );
}

/** Same, keyed by the EOA the profile page knows; resolves its Polymarket proxy wallet first. */
export async function getPolymarketActivityTimelineByAddress({
    address,
    indicator,
    locale,
    signal,
}: {
    address: string;
    indicator?: PageIndicator;
    locale?: Locale;
    signal?: AbortSignal;
}) {
    const profile = await getProfile(address);
    if (!profile?.proxy) return createPageable(EMPTY_LIST, createIndicator(indicator));
    return getPolymarketUserActivity({ owner: address, proxyWallet: profile.proxy, indicator, locale, signal });
}
