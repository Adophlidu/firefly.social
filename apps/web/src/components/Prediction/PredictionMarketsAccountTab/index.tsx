'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { PredictionPlatform, Source } from '@dimensiondev/enums';
import { skipToken, useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { memo, use, useCallback, useMemo, useState } from 'react';

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { MarketsAccountDataTab } from '#/components/Prediction/PredictionMarketsAccountTab/MarketsAccountDataTab.js';
import {
    MarketsAccountDataTabContent,
    MarketsCurrentPositions,
    PredictionOpenOrders,
} from '#/components/Prediction/PredictionMarketsAccountTab/MarketsAccountDataTabContent.js';
import {
    type SportAccountTabApi,
    SportAccountTabContext,
} from '#/components/Prediction/PredictionMarketsAccountTab/SportAccountTabContext.js';
import { STALE_TIMES } from '#/constants/query.js';
import { collectMarketConditionIds } from '#/helpers/prediction/collectMarketConditionIds.js';
import { sortMarkets } from '#/helpers/prediction/selectPolymarketListMarketsForDisplay.js';
import { usePolymarketOrderCancelledSubscriber } from '#/hooks/usePolymarketOrderCancelledSubscriber.js';
import { getAccountMarketPositions } from '#/providers/firefly/prediction/getAccountMarketPositions.js';
import { getPredictionOpenOrders } from '#/providers/prediction/getPredictionOpenOrders.js';
import { MarketsAccountTabType } from '#/providers/prediction/polymarket/constants.js';
import {
    captureOpinionEventTabClick,
    capturePolymarketEventTabClick,
} from '#/providers/telemetry/capturePolymarketEvent.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

interface PredictionMarketsAccountTabProps {
    platform: PredictionPlatform;
    eventSlug?: string;
    marketsContent?: ReactNode;
}

export const PredictionMarketsAccountTab = memo<PredictionMarketsAccountTabProps>(function PredictionMarketsAccountTab({
    eventSlug,
    marketsContent,
    platform,
}) {
    const { event } = use(PredictionContext);

    // Refresh the open-orders list when the wallet confirms a cancel (inline or deep link).
    usePolymarketOrderCancelledSubscriber();

    const [currentTab, setCurrentTab] = useState(MarketsAccountTabType.Markets);
    const { currentProfileSession } = useFireflyProfileStore();

    const markets = event?.markets || EMPTY_LIST;
    // The same order as the event's list card (BetItem): by probability when the event asks for it
    // (`sortBy: 'price'`, e.g. "who wins"), by threshold for ladders, so the detail page does not
    // reshuffle what the card showed (#11829 M20).
    const sortedMarkets = useMemo(() => sortMarkets(markets, event?.sortBy), [markets, event?.sortBy]);
    const marketIds = collectMarketConditionIds(markets);
    const enabled = !!currentProfileSession && platform === PredictionPlatform.Polymarket && marketIds.length > 0;
    const { data: positionAccounts } = useQuery({
        queryKey: [
            Source.Prediction,
            'current-orders',
            platform,
            marketIds.join(','),
            currentProfileSession?.profileId,
        ],
        enabled,
        queryFn: enabled
            ? async () => {
                  return getAccountMarketPositions(marketIds);
              }
            : skipToken,
    });
    const { data: openOrders } = useQuery({
        queryKey: [Source.Prediction, 'open-orders', platform, 'all', currentProfileSession?.profileId],
        staleTime: STALE_TIMES.MINUTE_5,
        enabled,
        queryFn: enabled ? () => getPredictionOpenOrders({ platform }) : skipToken,
        select: (data) => {
            const orders = data?.data || EMPTY_LIST;
            return orders.filter((order) => marketIds.includes(order.market));
        },
    });

    const wallets: Array<{
        wallet: string;
        proxy: string;
    }> = useMemo(
        () =>
            positionAccounts?.flatMap((x) =>
                x.wallet && x.proxy
                    ? [
                          {
                              wallet: x.wallet,
                              proxy: x.proxy,
                          },
                      ]
                    : [],
            ) || [],
        [positionAccounts],
    );

    const hasAccountData = wallets.length > 0 || !!openOrders?.length;
    const effectiveTab = hasAccountData ? currentTab : MarketsAccountTabType.Markets;

    // Telemetry for Positions/Open Orders on the sport surface (the sport tab bar lives in
    // SportMarketsSection; tab STATE is in the URL, so this callback only records analytics).
    const handleAccountTabSelect = useCallback(
        (tab: MarketsAccountTabType.Positions | MarketsAccountTabType.Orders) => {
            // Mirrors MarketsAccountDataTab's tab-name mapping.
            const tabName = tab === MarketsAccountTabType.Positions ? 'Positions' : 'Open order';
            const slug = eventSlug || event?.id;
            if (!slug) return;
            if (platform === 'polymarket') {
                capturePolymarketEventTabClick(slug, tabName);
            } else if (platform === 'opinion') {
                captureOpinionEventTabClick(slug, tabName);
            }
        },
        [eventSlug, event?.id, platform],
    );

    // Account data handed to the sport tab bar. Stable per relevant dep change so the sport
    // section doesn't re-render on every shell render.
    const accountApi = useMemo<SportAccountTabApi>(
        () => ({
            hasAccountData,
            onAccountTabSelect: handleAccountTabSelect,
            positionsNode: (
                <MarketsCurrentPositions
                    markets={markets}
                    platform={platform}
                    wallets={wallets}
                    eventId={event?.id ?? ''}
                />
            ),
            ordersNode: <PredictionOpenOrders platform={platform} markets={markets} />,
        }),
        [hasAccountData, handleAccountTabSelect, markets, platform, wallets, event?.id],
    );

    if (!event) return null;

    const firstMarket = markets[0];
    if (
        !marketsContent &&
        !wallets.length &&
        markets.length <= 1 &&
        (firstMarket?.isClosed || firstMarket?.isResolved)
    ) {
        return null;
    }

    // Sport surface: the sport tab bar (inside marketsContent) owns the combined bar, so we
    // skip the standalone account bar and hand the account state/data down via context.
    if (marketsContent) {
        return <SportAccountTabContext.Provider value={accountApi}>{marketsContent}</SportAccountTabContext.Provider>;
    }

    return (
        <div>
            {hasAccountData ? (
                <MarketsAccountDataTab
                    platform={platform}
                    eventSlug={eventSlug || event.id}
                    currentTab={currentTab}
                    onTabChange={setCurrentTab}
                />
            ) : null}
            <MarketsAccountDataTabContent
                markets={sortedMarkets}
                platform={platform}
                wallets={wallets}
                eventSlug={eventSlug || event.id}
                eventTitle={event.title}
                eventId={event.id}
                currentTab={effectiveTab}
                marketsContent={marketsContent}
            />
        </div>
    );
});
