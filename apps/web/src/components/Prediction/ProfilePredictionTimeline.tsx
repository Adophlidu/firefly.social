'use client';

import { PredictionPlatform, ScrollListKey, Source } from '@dimensiondev/enums';
import type { NoResultsFallbackSize } from '@dimensiondev/ui/NoResultsFallback';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { memo, useCallback, useMemo } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { PredictionActivityItem } from '#/components/Prediction/PredictionActivityItem.js';
import { enrichActivityWithFifa } from '#/helpers/prediction/fifaMatchResults.js';
import { useFifaMatchResults } from '#/hooks/prediction/useFifaMatchResults.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getPredictionTimelineByAddress } from '#/providers/firefly/prediction/getPredictionTimelineByAddress.js';
import { captureProfilePolymarketLinkClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

const PLATFORMS: PredictionPlatform[] = [PredictionPlatform.Polymarket];

interface ProfilePredictionTimelineProps {
    address: string;
    /** The empty state's size; the Firefly profile tabs use 'md' throughout. */
    fallbackSize?: NoResultsFallbackSize;
}

function getPredictionActivityItem(data: BetsActivity, onClick?: () => void) {
    return <PredictionActivityItem activity={data} onLinkClick={onClick} />;
}

export const ProfilePredictionTimeline = memo<ProfilePredictionTimelineProps>(function ProfilePredictionTimeline({
    address,
    fallbackSize,
}) {
    const locale = useLocale();

    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['bets', 'list', 'profile', address.toLowerCase(), locale],
        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            return getPredictionTimelineByAddress({
                walletAddresses: [address],
                indicator,
                platforms: PLATFORMS,
                locale,
            });
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        select: (data) => data.pages.flatMap((x) => x.data),
    });

    // Overlay FIFA penalty-shootout data so drawn matches can render shootout dots.
    const hasSportActivity = useMemo(
        () => (queryResult.data ?? []).some((activity) => !!activity.sportData),
        [queryResult.data],
    );
    const fifaMatchResults = useFifaMatchResults({ enabled: hasSportActivity, refetchInterval: false });

    const enrichedQueryResult = useMemo(() => {
        const data = (queryResult.data ?? []).map((activity) =>
            enrichActivityWithFifa(activity, fifaMatchResults?.get(activity.topicId)),
        );
        return { ...queryResult, data };
    }, [queryResult, fifaMatchResults]);

    const onPolymarketLinkClick = useCallback(() => {
        captureProfilePolymarketLinkClick();
    }, []);

    return (
        <ListInPage
            source={Source.Prediction}
            key={Source.Prediction}
            queryResult={enrichedQueryResult}
            VirtualListProps={{
                listKey: `${ScrollListKey.Prediction}:${address}`,
                computeItemKey: (index, data) => `${data.transactionHash}-${index}`,
                itemContent: (_, item) => getPredictionActivityItem(item, onPolymarketLinkClick),
            }}
            NoResultsFallbackProps={{
                size: fallbackSize,
                message: <Trans>No predictions yet</Trans>,
                description: <Trans>Polymarket orders from this wallet will show up here.</Trans>,
            }}
        />
    );
});
