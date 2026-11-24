'use client';

import type { PredictionPlatform } from '@dimensiondev/enums';
import { ScrollListKey, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { ListInPage } from '#/components/ListInPage.js';
import { PredictionTradeItem } from '#/components/Prediction/PredictionTradeItem.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getPredictionTimelineByAddress } from '#/providers/firefly/prediction/getPredictionTimelineByAddress.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

interface PredictionTradeListProps {
    address: string;
    platform: PredictionPlatform;
    proxyAddress?: string;
    polymarketName?: string;
    opinionName?: string;
}
interface Options {
    trade: BetsActivity;
    listKey: string;
    platform: PredictionPlatform;
    index: number;
    targetProfileInfo?: {
        address: string;
        proxyAddress?: string;
        polymarketName?: string;
        opinionName?: string;
        isFireflyUser?: boolean;
        fireflyAccountId?: string;
    };
}

const getTradeItem = ({ trade, platform, index, targetProfileInfo }: Options) => {
    return (
        <PredictionTradeItem
            trade={trade}
            key={`${trade.slug}-${index}`}
            platform={platform}
            targetProfileInfo={targetProfileInfo}
        />
    );
};

export function PredictionTradeList({
    address,
    platform,
    proxyAddress,
    polymarketName,
    opinionName,
}: PredictionTradeListProps) {
    const locale = useLocale();
    const { currentProfileSession } = useFireflyProfileStore();

    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['bets', 'trades', address.toLowerCase(), locale],
        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            try {
                return await getPredictionTimelineByAddress({
                    walletAddresses: [address],
                    platforms: [platform],
                    indicator,
                    size: 15,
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

    if (!queryResult.isFetchingNextPage && queryResult.isFetching) {
        return <Loading />;
    }

    return (
        <>
            {/* Column headings only above rows; an empty list shows just the empty state. */}
            {queryResult.data.length ? (
                <div className="hidden items-center p-4 md:flex">
                    <span className="w-[130px] text-caption uppercase text-second">
                        <Trans>ACTIVITY</Trans>
                    </span>
                    <span className="flex-1 text-caption uppercase text-second">
                        <Trans>MARKET</Trans>
                    </span>
                    <span className="w-[176px] pl-6 text-right text-caption uppercase text-second">
                        <Trans>TOTAL</Trans>
                    </span>
                </div>
            ) : null}
            <ListInPage
                source={Source.Prediction}
                key={Source.Prediction}
                queryResult={queryResult}
                VirtualListProps={{
                    useWindowScroll: true,
                    listKey: `${ScrollListKey.Prediction}:trades`,
                    computeItemKey: (index, trade) => `${trade.slug}-${index}`,
                    itemContent: (index, trade) =>
                        getTradeItem({
                            index,
                            trade,
                            listKey: `${ScrollListKey.Prediction}:trades`,
                            platform,
                            targetProfileInfo: {
                                address,
                                proxyAddress,
                                polymarketName,
                                opinionName,
                                isFireflyUser: !!currentProfileSession,
                                fireflyAccountId: currentProfileSession?.profileId?.toString(),
                            },
                        }),
                }}
                NoResultsFallbackProps={{
                    size: 'md',
                    message: <Trans>No trades found in this wallet</Trans>,
                }}
            />
        </>
    );
}
