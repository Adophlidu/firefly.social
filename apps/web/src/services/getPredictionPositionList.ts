import type { Locale } from '@dimensiondev/enums';
import { PredictionPlatform } from '@dimensiondev/enums';
import type { PolymarketV2PositionSortBy, PolymarketV2PositionSortDirection } from '@dimensiondev/types/firefly';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { unreachable } from '@dimensiondev/utils/unreachable';

import { getClosedPositions } from '#/providers/firefly/prediction/getClosedPositions.js';
import { getCurrentPositions } from '#/providers/firefly/prediction/getCurrentPositions.js';
import { getPredictionHistoryList } from '#/providers/firefly/prediction/getPredictionHistoryList.js';
import { getRedeemablePositions } from '#/providers/firefly/prediction/getRedeemablePositions.js';
import type { PolymarketPositionV2Data } from '#/providers/types/Firefly.js';
import type { PredictionPositionDataForUI } from '#/types/prediction.js';

interface Options {
    address: string;
    isProxyAddress?: boolean;
    limit?: number;
    indicator?: PageIndicator;
    eventId?: string;
    locale?: Locale;
    positionType?: 'current' | 'closed';
    sortBy?: PolymarketV2PositionSortBy;
    sortDirection?: PolymarketV2PositionSortDirection;
    /** Merge unclaimed (redeemable) resolved positions into the current list, polymarket.com-style. */
    includeClaimable?: boolean;
}

/**
 * Settlement (deal price → realized PnL) not yet computed by data-api.
 * Closed rows: realizedPnl stays null until settled (0 is a settled breakeven, not pending).
 * Redeemable rows: curPrice stays a live mid price until it snaps to exactly 0 or 1.
 * Gated on `redeemable === true` — the key is present on every current-endpoint row, so
 * ordinary open positions would otherwise always match.
 */
export function computePositionConfirming(position: PolymarketPositionV2Data, isClosed: boolean): boolean {
    return isClosed
        ? position.realizedPnl === null || position.realizedPnl === undefined
        : position.redeemable === true &&
              (position.curPrice === null ||
                  position.curPrice === undefined ||
                  (position.curPrice > 0 && position.curPrice < 1));
}

export function mapV2ToUI(position: PolymarketPositionV2Data, isClosed: boolean): PredictionPositionDataForUI {
    // Keyed on the caller's endpoint, not on field presence: the closed endpoint also returns
    // `redeemable: false` and `cashPnl: 0`, and the realized PnL lives in `realizedPnl`.
    const isCurrent = !isClosed;
    const curPrice = position.curPrice ?? 0;
    const size = (isClosed ? position.totalBought : position.size) ?? 0;
    const avgPrice = position.avgPrice ?? 0;
    const totalBought = position.totalBought ?? 0;
    const pnl = (isCurrent ? position.cashPnl : position.realizedPnl) || 0;
    const pnlRate = Math.max(
        -1,
        isCurrent && position.percentPnl ? position.percentPnl / 100 : avgPrice ? pnl / (totalBought * avgPrice) : 0,
    );
    const isConfirming = computePositionConfirming(position, isClosed);

    return {
        Id: position.conditionId ?? '',
        IsClaim: isClosed,
        avg_price: avgPrice,
        closed_time: isClosed ? (position.timestamp ?? null) : null,
        endDate: position.endDate,
        endTime: position.endTime,
        conditionId: position.conditionId ?? '',
        cur_price: curPrice,
        current_value: isClosed ? avgPrice * totalBought + pnl : (position.currentValue ?? curPrice * size),
        event_slugs: position.eventSlug ? [position.eventSlug] : [],
        image: position.icon,
        is_closed: isClosed,
        isClaimable: position.redeemable ?? false,
        isWin: pnl > 0,
        isConfirming,
        // Claim-deep-link payload parity with apps/wallet's mapPolymarketV2ToLegacy:
        // the wallet claim flow branches on negRisk (contract choice), offset (amount
        // tuple index) and tokenId (optimistic cache removal).
        negRisk: position.negativeRisk ?? false,
        offset: position.outcomeIndex ?? 0,
        tokenId: position.asset ?? '',
        marketSlug: position.slug ?? '',
        outcomeIndex: position.outcomeIndex,
        pnl,
        pnl_rate: pnlRate,
        resolvedResult: position.resolvedResult,
        shares: size,
        title: position.title,
        total_buy: totalBought,
        vote_status: position.outcome ?? '',
    };
}

export async function getPredictionPositionList(
    platform: PredictionPlatform,
    options: Options,
): Promise<Pageable<PredictionPositionDataForUI, PageIndicator>> {
    switch (platform) {
        case PredictionPlatform.Polymarket: {
            const {
                positionType = 'current',
                address,
                indicator,
                limit,
                eventId,
                sortBy,
                sortDirection,
                locale,
                includeClaimable,
            } = options;
            const isClosed = positionType === 'closed';

            if (isClosed) {
                // Redeemable (unclaimed) positions are surfaced in the current list instead —
                // see the includeClaimable branch below.
                const closedResult = await getClosedPositions({
                    address,
                    indicator,
                    limit,
                    eventId,
                    sortBy,
                    sortDirection,
                    locale,
                });

                return {
                    ...closedResult,
                    data: closedResult.data.map((p) => mapV2ToUI(p, true)).filter((p) => p.shares > 0),
                };
            }

            const isFirstPage = !indicator?.id;
            const [currentResult, redeemableResult] = await Promise.all([
                getCurrentPositions({ address, indicator, limit, eventId, locale }),
                // Unclaimed positions ride along on the first page only; later pages fetch open
                // positions only, so no duplicates across pages (the two sets are disjoint by
                // the redeemable flag).
                includeClaimable && isFirstPage
                    ? // Supplementary rows — degrade to "no claimable rows shown" instead of
                      // blanking the whole active list when this fetch fails.
                      getRedeemablePositions({ address, eventId, locale }).catch(() => [])
                    : Promise.resolve([]),
            ]);

            const currentUI = currentResult.data.map((position) => mapV2ToUI(position, false));
            const redeemableUI = redeemableResult.map((position) => mapV2ToUI(position, false));

            // Both sources are CURRENT-sorted; merge them into one stable current_value DESC order.
            const merged = [...currentUI, ...redeemableUI].sort(
                (a, b) => (b.current_value ?? 0) - (a.current_value ?? 0),
            );

            // Pagination keeps following the open-positions cursor.
            return {
                ...currentResult,
                data: merged,
            };
        }
        case PredictionPlatform.Opinion: {
            const result = await getPredictionHistoryList({
                wallet: options.address,
                is_proxy: options.isProxyAddress ?? false,
                limit: options.limit,
                indicator: options.indicator,
                platform: PredictionPlatform.Opinion,
            });

            return {
                ...result,
                data: result.data.map<PredictionPositionDataForUI>((position) => ({
                    ...position,
                    event_slugs: [],
                    Id: position.conditionId,
                    IsClaim: false,
                    is_closed: false,
                    pnl: position.notfill_pnl,
                    pnl_rate: position.pnl_rate,
                    outcomeIndex: position.offset,
                    total_buy: position.shares || 0,
                    current_value: (position.cur_price || 0) * (position.shares || 0),
                })),
            };
        }
        default:
            unreachable(platform);
    }
}
