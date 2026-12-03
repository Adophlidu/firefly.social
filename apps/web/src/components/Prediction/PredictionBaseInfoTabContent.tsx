'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { PredictionMarketResolution } from '@dimensiondev/ui/PredictionMarketResolution';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { type ReactNode, use, useCallback, useMemo, useRef } from 'react';

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { dynamic } from '#/esm/dynamic.js';
import { BetsEventInfoTab, useBetsEventInfoTab } from '#/hooks/prediction/useBetsEventInfoTab.js';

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
const PredictionEventTakes = dynamic(
    () => import('#/components/Prediction/PredictionEventTakes.js').then((m) => m.PredictionEventTakes),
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
    // Comments tab is Polymarket-only (not Opinion), for every event with a slug.
    const showTakes = FEATURE_FLAGS.takes && platform === PredictionPlatform.Polymarket && !!eventSlug;
    const [tab] = useBetsEventInfoTab(showResolution, showTakes);

    const marketIds = useMemo(
        () => detail?.markets.map((x) => (platform === PredictionPlatform.Opinion ? x.questionId : x.conditionId)),
        [detail?.markets, platform],
    );

    const containerRef = useRef<HTMLDivElement>(null);

    // After a Take is posted, bring the list (where it lands) up under the sticky tab bar.
    const scrollToTabs = useCallback(() => {
        containerRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, []);

    if (!detail || !marketIds) return null;

    // min-h keeps the page tall enough while a panel loads, so the browser never clamps the scroll up.
    return (
        <div ref={containerRef} className="min-h-screen scroll-mt-[calc(var(--mobile-header-offset,54px)+49px)]">
            {renderTab()}
        </div>
    );

    function renderTab(): ReactNode {
        if (!detail || !marketIds) return null;

        switch (tab) {
            case BetsEventInfoTab.Takes:
                if (!showTakes || !eventSlug) return null;
                return <PredictionEventTakes eventSlug={eventSlug} onSent={scrollToTabs} />;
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
                return <PredictionMarketResolution market={detail.markets[0]} />;
            default:
                safeUnreachable(tab);
                return null;
        }
    }
}
