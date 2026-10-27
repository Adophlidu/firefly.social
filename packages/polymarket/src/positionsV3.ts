/**
 * Mask-X-Backend `/v3/polymarket/{current,closed}/positions`: raw Polymarket Data API `/v2/positions`
 * rows, cursor-paged. Combo positions are served by separate `/combos` routes and never appear here.
 */

/** `OPEN` (the upstream default) also contains resolved rows that are not redeemed yet. */
export type PolymarketPositionStatus = 'OPEN' | 'REDEEMABLE' | 'REDEEMABLE_LOST' | 'MERGEABLE' | 'CLOSED';

export type PolymarketPositionSortBy =
    | 'CURRENT_VALUE'
    | 'PRICE'
    | 'TOKENS'
    | 'UNREALIZED_PNL'
    | 'REALIZED_PNL'
    | 'TOTAL_PNL'
    | 'TIMESTAMP';

export interface PolymarketPositionV3 {
    proxy_wallet?: string;
    /** Position id: a protocol v2 position id or a v1 CTF token id; the claim body's `token_id`. */
    token_id?: string;
    condition_id?: string;
    current_size?: number;
    avg_price?: number;
    entry_cost_usdc?: number;
    current_price?: number | null;
    current_value?: number;
    total_size?: number;
    /** null while data-api has not computed the settlement yet. */
    realized_pnl?: number | null;
    unrealized_pnl?: number;
    total_pnl?: number;
    percent_pnl?: number;
    percent_realized_pnl?: number;
    status?: PolymarketPositionStatus;
    redeemable?: boolean;
    mergeable?: boolean;
    negative_risk?: boolean;
    title?: string;
    slug?: string;
    icon?: string;
    event_id?: string;
    event_slug?: string;
    outcome?: string;
    outcome_index?: number;
    opposite_outcome?: string;
    opposite_token_id?: string;
    end_date?: string;
    end_time?: string;
    /** Unix seconds of the last trade or redemption. */
    last_event_at?: number;
    resolved_result?: string;
    uma_resolution_status?: string;
    uma_resolution_statuses?: string[];
}

export interface PolymarketPositionsV3Page {
    result: PolymarketPositionV3[] | null;
    next_cursor: string | null;
}

/** The camelCase row shape both apps were built on (the v2 compat routes). */
export interface PolymarketPositionCompat {
    proxyWallet?: string;
    asset?: string;
    conditionId?: string;
    size?: number;
    avgPrice?: number;
    initialValue?: number;
    currentValue?: number;
    cashPnl?: number;
    percentPnl?: number;
    totalBought?: number;
    realizedPnl?: number | null;
    percentRealizedPnl?: number;
    curPrice?: number | null;
    redeemable?: boolean;
    mergeable?: boolean;
    title?: string;
    slug?: string;
    icon?: string;
    eventId?: string;
    eventSlug?: string;
    outcome?: string;
    outcomeIndex?: number;
    oppositeOutcome?: string;
    oppositeAsset?: string;
    endDate?: string;
    endTime?: string;
    negativeRisk?: boolean;
    timestamp?: number;
    resolvedResult?: string;
    umaResolutionStatus?: string;
    umaResolutionStatuses?: string[];
}

/**
 * Maps a v3 row onto the compat shape. Unlike the backend's v2 compat mapper it keeps
 * `realized_pnl: null` (the pending-settlement signal) and fills `timestamp` from `last_event_at`.
 */
export function toPolymarketPositionCompat(row: PolymarketPositionV3): PolymarketPositionCompat {
    return {
        proxyWallet: row.proxy_wallet,
        asset: row.token_id,
        conditionId: row.condition_id,
        size: row.current_size,
        avgPrice: row.avg_price,
        initialValue: row.entry_cost_usdc,
        currentValue: row.current_value,
        cashPnl: row.unrealized_pnl,
        percentPnl: row.percent_pnl,
        totalBought: row.total_size,
        realizedPnl: row.realized_pnl,
        percentRealizedPnl: row.percent_realized_pnl,
        curPrice: row.current_price,
        redeemable: row.redeemable,
        mergeable: row.mergeable,
        title: row.title,
        slug: row.slug,
        icon: row.icon,
        eventId: row.event_id,
        eventSlug: row.event_slug,
        outcome: row.outcome,
        outcomeIndex: row.outcome_index,
        oppositeOutcome: row.opposite_outcome,
        oppositeAsset: row.opposite_token_id,
        endDate: row.end_date,
        endTime: row.end_time,
        negativeRisk: row.negative_risk,
        timestamp: row.last_event_at,
        resolvedResult: row.resolved_result,
        umaResolutionStatus: row.uma_resolution_status,
        umaResolutionStatuses: row.uma_resolution_statuses,
    };
}

/**
 * Translates the v2 compat sort keys the apps expose (`PolymarketV2PositionSortBy`). v3 has no
 * average-price or title sort, so `AVGPRICE` and `TITLE` map to undefined and callers sort client-side.
 */
export function toPolymarketPositionSortBy(sortBy: string | undefined): PolymarketPositionSortBy | undefined {
    switch (sortBy) {
        case 'CURRENT':
            return 'CURRENT_VALUE';
        case 'TIMESTAMP':
            return 'TIMESTAMP';
        case 'REALIZEDPNL':
            return 'REALIZED_PNL';
        default:
            return undefined;
    }
}

/**
 * Query for `/v3/polymarket/current/positions`. The v2 compat routes dropped OPEN/REDEEMABLE rows
 * under 0.1 shares by default; v3 forwards no size filter unless asked, so pass `dustThreshold`.
 */
export function createPolymarketPositionsV3Query(params: {
    user: string;
    status: PolymarketPositionStatus;
    cursor: string | null;
    limit: number;
    eventId?: string;
    sortBy?: PolymarketPositionSortBy;
    sortDirection?: 'ASC' | 'DESC';
    locale?: string;
    dustThreshold: number;
}) {
    return {
        user: params.user,
        status: params.status,
        limit: params.limit,
        ...(params.cursor ? { cursor: params.cursor } : {}),
        ...(params.eventId ? { event_id: params.eventId } : {}),
        ...(params.sortBy ? { sort_by: params.sortBy } : {}),
        ...(params.sortDirection ? { sort_direction: params.sortDirection } : {}),
        ...(params.locale ? { locale: params.locale } : {}),
        ...(params.status === 'OPEN' || params.status === 'REDEEMABLE'
            ? { filter_type: 'TOKENS', filter_amount: params.dustThreshold }
            : {}),
    };
}

// Bounds the refill loop when most OPEN rows are filtered out as redeemable.
const MAX_PAGE_REQUESTS = 5;

/**
 * Reads one page of compat rows from `cursor`. With `excludeRedeemable`, OPEN rows that are already
 * redeemable are dropped and the page is refilled from the next cursor, so callers that list them
 * separately still get up to `limit` rows.
 */
export async function collectPolymarketPositionsV3(
    fetchPage: (params: { cursor: string | null; limit: number }) => Promise<PolymarketPositionsV3Page>,
    {
        cursor = null,
        limit,
        excludeRedeemable = false,
    }: { cursor?: string | null; limit: number; excludeRedeemable?: boolean },
): Promise<{ positions: PolymarketPositionCompat[]; nextCursor: string | null }> {
    const positions: PolymarketPositionCompat[] = [];
    let nextCursor = cursor;

    for (let request = 0; request < MAX_PAGE_REQUESTS; request += 1) {
        const page = await fetchPage({ cursor: nextCursor, limit: limit - positions.length });
        const rows = (page.result ?? []).map(toPolymarketPositionCompat);
        positions.push(...(excludeRedeemable ? rows.filter((row) => !row.redeemable) : rows));
        nextCursor = page.next_cursor;

        if (!excludeRedeemable || !nextCursor || positions.length >= limit) break;
    }

    return { positions, nextCursor };
}
