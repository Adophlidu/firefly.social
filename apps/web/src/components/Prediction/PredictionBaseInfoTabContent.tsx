'use client';

import { BetsMarketResolveStatus, PredictionPlatform } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { PredictionMarketResolution } from '@dimensiondev/ui/PredictionMarketResolution';
import { safeUnreachable } from '@dimensiondev/utils';
import { Trans } from '@lingui/react/macro';
import { use, useMemo } from 'react';

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { FIFA_SLUG } from '#/constants/bets.js';
import { dynamic } from '#/esm/dynamic.js';
import { BetsEventInfoTab, useBetsEventInfoTab } from '#/hooks/prediction/useBetsEventInfoTab.js';

function renderStatusLabel(status: BetsMarketResolveStatus, outcomeLabel: string) {
    switch (status) {
        case BetsMarketResolveStatus.Proposed:
            return <Trans>Outcome proposed: {outcomeLabel}</Trans>;
        case BetsMarketResolveStatus.Disputed:
            return <Trans>Disputed</Trans>;
        case BetsMarketResolveStatus.NoDisputed:
            return <Trans>No dispute</Trans>;
        case BetsMarketResolveStatus.Resolved:
            return <Trans>Final outcome: {outcomeLabel}</Trans>;
        case BetsMarketResolveStatus.Review:
            return <Trans>Final review</Trans>;
        default:
            safeUnreachable(status);
            return null;
    }
}

const PredictionMarketTopHolders = dynamic(
    () =>
        import('#/components/Prediction/PredictionMarketTopHolders/index.js').then((m) => m.PredictionMarketTopHolders),
    { ssr: false, loading: () => <Loading /> },
);
const PredictionTradeTimeline = dynamic(
    () => import('#/components/Prediction/PredictionTradeTimeline.js').then((m) => m.PredictionTradeTimeline),
    { ssr: false, loading: () => <Loading /> },
);
const PredictionEventInfo = dynamic(
    () => import('#/components/Prediction/PredictionEventInfo.js').then((m) => m.PredictionEventInfo),
    {
        ssr: false,
        loading: () => <Loading />,
    },
);
const PredictionEventComments = dynamic(
    () => import('#/components/Prediction/PredictionEventComments.js').then((m) => m.PredictionEventComments),
    {
        ssr: false,
        loading: () => <Loading />,
    },
);

interface PredictionBaseInfoTabContentProps {
    platform: PredictionPlatform;
    showResolution?: boolean;
    eventSlug?: string;
    eventTitle?: string;
}

export function PredictionBaseInfoTabContent({
    platform,
    showResolution,
    eventSlug,
    eventTitle,
}: PredictionBaseInfoTabContentProps) {
    const { event: detail, market } = use(PredictionContext);
    // Orb comments are FIFA-only for now.
    const showComments = !!eventSlug?.startsWith(FIFA_SLUG);
    const [tab] = useBetsEventInfoTab(showResolution, showComments);

    const marketIds = useMemo(
        () => detail?.markets.map((x) => (platform === PredictionPlatform.Opinion ? x.questionId : x.conditionId)),
        [detail?.markets, platform],
    );

    if (!detail || !marketIds) return null;

    switch (tab) {
        case BetsEventInfoTab.Comments:
            if (!showComments || !eventSlug) return null;
            return <PredictionEventComments eventSlug={eventSlug} />;
        case BetsEventInfoTab.TopHolders:
            return (
                <PredictionMarketTopHolders
                    platform={platform}
                    markets={detail.markets}
                    eventSlug={eventSlug}
                    eventTitle={eventTitle}
                />
            );
        case BetsEventInfoTab.Trades:
            return <PredictionTradeTimeline platform={platform} marketIds={marketIds} eventSlug={eventSlug} />;
        case BetsEventInfoTab.Info:
            return (
                <PredictionEventInfo
                    eventId={detail.id}
                    platform={platform}
                    tags={detail.tags}
                    volume={detail.volume}
                    endDate={detail.endTime}
                    description={market?.description || detail.description}
                />
            );
        case BetsEventInfoTab.Resolution:
            return <PredictionMarketResolution market={detail.markets[0]} renderStatusLabel={renderStatusLabel} />;
        default:
            safeUnreachable(tab);
            return null;
    }
}
