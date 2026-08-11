'use client';

import { PredictionPlatform, ScrollListKey, Source } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Loading } from '@dimensiondev/ui/Loading';
import { classNames } from '@dimensiondev/utils/classNames';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { parseAsBoolean, useQueryState } from 'nuqs';
import { memo, Suspense } from 'react';

import { ErrorBoundary } from '#/components/ErrorBoundary/index.js';
import { ListInPage } from '#/components/ListInPage.js';
import { PredictionTradeTimelineItem } from '#/components/Prediction/PredictionTradeTimelineItem.js';
import { STALE_TIMES } from '#/constants/query.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getBetsTradeList } from '#/providers/firefly/prediction/getBetsTradeList.js';
import { capturePolymarketEventTradesTabClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

interface Props {
    platform: PredictionPlatform;
    marketIds: string[];
    eventSlug?: string;
}

function getTradeItem(trade: BetsActivity, platform: PredictionPlatform, eventSlug?: string) {
    return <PredictionTradeTimelineItem trade={trade} platform={platform} eventSlug={eventSlug} />;
}

const PredictionTradeTimelineContent = memo<
    Props & {
        isFollowing: boolean;
    }
>(function PredictionTradeTimelineContent({ platform, marketIds, eventSlug, isFollowing }) {
    const locale = useLocale();
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['bets', 'trades-timeline', platform, marketIds.join(','), `${isFollowing}`, locale],
        staleTime: STALE_TIMES.MINUTE_2,

        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            try {
                return await getBetsTradeList({
                    indicator,
                    platform,
                    size: 20,
                    isFollowing,
                    conditionIds: marketIds,
                    locale,
                });
            } catch {
                return createPageable([], indicator);
            }
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        select: (data) => data.pages.flatMap((x) => x.data),
    });
    const tabKey = isFollowing ? 'following' : 'global';

    return (
        <ListInPage
            source={Source.Prediction}
            key={`${Source.Prediction}-${tabKey}`}
            queryResult={queryResult}
            VirtualListProps={{
                useWindowScroll: true,
                listKey: `${ScrollListKey.Prediction}:trades-timeline:${tabKey}`,
                computeItemKey: (index, trade) => `${trade.slug}-${tabKey}-${index}`,
                itemContent: (index, trade) => getTradeItem(trade, platform, eventSlug),
            }}
            NoResultsFallbackProps={{
                className: 'mt-20',
                message: <Trans>No trades found</Trans>,
                icon: <div />,
            }}
        />
    );
});

export const PredictionTradeTimeline = memo<Props>(function PredictionTradeTimeline({
    platform,
    marketIds,
    eventSlug,
}) {
    const isLogin = useIsLoginFirefly();
    const [isFollowing, setIsFollowing] = useQueryState('isFollowing', parseAsBoolean.withDefault(false));

    return (
        <div className="min-h-[512px] space-y-4">
            {isLogin ? (
                <div className="m-4 mb-0 inline-flex h-7 rounded-md border border-secondaryLine text-xs">
                    <ClickableButton
                        className={classNames(
                            'px-2',
                            !isFollowing ? 'bg-lightBg font-semibold text-main' : 'font-medium text-second',
                        )}
                        onClick={() => {
                            if (platform === PredictionPlatform.Polymarket && eventSlug) {
                                capturePolymarketEventTradesTabClick(eventSlug, 'Global');
                            }
                            setIsFollowing(false);
                        }}
                    >
                        <Trans id="bets-trades-global" comment="Global">
                            Global
                        </Trans>
                    </ClickableButton>
                    <ClickableButton
                        className={classNames(
                            'px-2',
                            isFollowing ? 'bg-lightBg font-semibold text-main' : 'font-medium text-second',
                        )}
                        onClick={() => {
                            if (platform === PredictionPlatform.Polymarket && eventSlug) {
                                capturePolymarketEventTradesTabClick(eventSlug, 'Following');
                            }
                            setIsFollowing(true);
                        }}
                    >
                        <Trans id="bets-trades-following" comment="Following">
                            Following
                        </Trans>
                    </ClickableButton>
                </div>
            ) : null}
            <ErrorBoundary>
                <Suspense fallback={<Loading />}>
                    <PredictionTradeTimelineContent
                        platform={platform}
                        marketIds={marketIds}
                        eventSlug={eventSlug}
                        isFollowing={isLogin ? isFollowing : false}
                    />
                </Suspense>
            </ErrorBoundary>
        </div>
    );
});
