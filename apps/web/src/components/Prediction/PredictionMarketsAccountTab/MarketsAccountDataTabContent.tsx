'use client';

import type { PredictionPlatform } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import type { ReactNode } from 'react';
import { memo } from 'react';

import { PredictionMarketList } from '#/components/Prediction/PredictionMarketList.js';
import { dynamic } from '#/esm/dynamic.js';
import { MarketsAccountTabType } from '#/providers/prediction/polymarket/constants.js';
import type { BetsMarketDataForUI } from '#/types/prediction.js';

// Exported so the sport shell can reuse the same ssr:false instances when it owns the
// combined tab bar (Positions / Open Orders are rendered inside SportMarketsSection).
export const MarketsCurrentPositions = dynamic(
    () =>
        import('#/components/Prediction/PredictionMarketsAccountTab/MarketsCurrentPositions.js').then(
            (m) => m.MarketsCurrentPositions,
        ),
    {
        ssr: false,
        loading: () => <Loading minHeight={274} />,
    },
);
export const PredictionOpenOrders = dynamic(
    () =>
        import('#/components/Prediction/PredictionMarketsAccountTab/PredictionOpenOrders.js').then(
            (m) => m.PredictionOpenOrders,
        ),
    {
        ssr: false,
        loading: () => <Loading minHeight={274} />,
    },
);

interface Props {
    markets: BetsMarketDataForUI[];
    platform: PredictionPlatform;
    wallets: Array<{
        wallet: string;
        proxy: string;
    }>;
    eventSlug?: string;
    eventTitle?: string;
    eventId: string;
    currentTab: MarketsAccountTabType;
    marketsContent?: ReactNode;
}

export const MarketsAccountDataTabContent = memo<Props>(function MarketsAccountDataTabContent({
    markets,
    platform,
    wallets,
    eventSlug,
    eventTitle,
    eventId,
    currentTab,
    marketsContent,
}) {
    switch (currentTab) {
        case MarketsAccountTabType.Markets:
            return marketsContent ? (
                marketsContent
            ) : (
                <PredictionMarketList
                    markets={markets}
                    platform={platform}
                    eventSlug={eventSlug}
                    eventTitle={eventTitle}
                />
            );
        case MarketsAccountTabType.Positions:
            return (
                <MarketsCurrentPositions markets={markets} platform={platform} wallets={wallets} eventId={eventId} />
            );
        case MarketsAccountTabType.Orders:
            return <PredictionOpenOrders platform={platform} markets={markets} />;
        default:
            safeUnreachable(currentTab);
            return null;
    }
});
