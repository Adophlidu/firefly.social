'use client';

import { useRouter } from '@bprogress/next';
import SwapEmptyIcon from '@dimensiondev/assets/swap-empty.svg';
import { EMPTY_LIST } from '@dimensiondev/constants';
import { ExploreType, ScrollListKey, Source } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';
import { useEffect, useLayoutEffect } from 'react';

import { ListInPage, type ListInPageProps } from '#/components/ListInPage.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { SwapActivityItem } from '#/components/Swap/SwapActivityItem.js';
import { resolveExploreUrl } from '#/helpers/resolveExploreUrl.js';
import { resolveRenderableSwapActivityPresentation } from '#/helpers/resolveSwapActivityPresentation.js';
import { useCurrentProfileIds } from '#/hooks/useCurrentProfile.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getFollowingSwapTimeline } from '#/providers/firefly/endpoint/getFollowingSwapTimeline.js';
import { getSwapTimelineByAddress } from '#/providers/firefly/endpoint/getSwapTimelineByAddress.js';
import type { SwapActivity } from '#/providers/types/Firefly.js';
import { useTransactionsStateStore } from '#/store/useTransactionsStore.js';

function getSwapActivityItemContent(
    index: number,
    activity: SwapActivity,
    tokenChainId?: number,
    tokenAddress?: string,
) {
    if (tokenChainId !== undefined && tokenAddress) {
        return (
            <SwapActivityItem
                activity={activity}
                surface="token"
                tokenChainId={tokenChainId}
                tokenAddress={tokenAddress}
            />
        );
    }

    return <SwapActivityItem activity={activity} />;
}

export type SwapTimelineProps = {
    NoResultsFallbackProps?: ListInPageProps['NoResultsFallbackProps'];
    chainId?: number;
    tokenAddress?: string;
    listSubScope?: string; // to isolate among lists
    /** ignore filter options from SwapStateStore */
    ignoreFilters?: boolean;
    onActivitiesUpdate?: (data: SwapActivity[]) => void;
} & (
    | {
          address: string;
          isFollowing?: false;
      }
    | {
          address?: string;
          isFollowing: true;
      }
);

export function SwapTimeline({
    isFollowing,
    address,
    chainId: propChainId,
    tokenAddress,
    listSubScope = '',
    ignoreFilters,
    NoResultsFallbackProps,
    onActivitiesUpdate,
}: SwapTimelineProps) {
    const isLogin = useIsLoginFirefly();
    const profileIds = useCurrentProfileIds();
    const { selectedChainId } = useTransactionsStateStore();
    const chainId = ignoreFilters ? propChainId : propChainId || selectedChainId;
    const isTokenSurface = propChainId !== undefined && !!tokenAddress;
    const router = useRouter();
    const queryKey = isFollowing
        ? ['swaps', 'following', profileIds, chainId, tokenAddress]
        : ['swaps', 'profile', address, profileIds, chainId, tokenAddress];

    const queryResult = useSuspenseInfiniteQuery({
        queryKey,
        networkMode: 'always',
        queryFn: async ({ pageParam }) => {
            if ((isFollowing && !isLogin) || (!isFollowing && !address)) return null;

            if (!isFollowing && address) {
                return getSwapTimelineByAddress(
                    address,
                    chainId ? [chainId] : [],
                    tokenAddress,
                    createIndicator(undefined, pageParam),
                );
            } else {
                return getFollowingSwapTimeline(
                    chainId ? [chainId] : [],
                    tokenAddress,
                    createIndicator(undefined, pageParam),
                );
            }
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage?.nextIndicator?.id,
        select: (data) => {
            const activities = compact(data.pages.flatMap((p) => p?.data));
            return activities.filter((activity) =>
                isTokenSurface
                    ? resolveRenderableSwapActivityPresentation(activity, {
                          surface: 'token',
                          chainId: propChainId,
                          tokenAddress,
                      }) !== null
                    : resolveRenderableSwapActivityPresentation(activity) !== null,
            );
        },
    });
    const { data: activities, fetchNextPage, hasNextPage, isFetching, isFetchNextPageError } = queryResult;

    useEffect(() => {
        if (activities.length > 0 || !hasNextPage || isFetching || isFetchNextPageError) {
            return;
        }

        void fetchNextPage({ cancelRefetch: false });
    }, [activities.length, fetchNextPage, hasNextPage, isFetchNextPageError, isFetching]);

    useLayoutEffect(() => {
        onActivitiesUpdate?.(activities);
        return () => {
            onActivitiesUpdate?.(EMPTY_LIST);
        };
    }, [activities, onActivitiesUpdate]);

    if (!isLogin && isFollowing) {
        return <NotLoginFallback source={Source.Swap} />;
    }

    return (
        <ListInPage
            source={Source.Wallet}
            queryResult={queryResult}
            NoResultsFallbackProps={{
                icon: isFollowing ? <SwapEmptyIcon width={134} height={144} className="mt-3" /> : null,
                message: isFollowing ? (
                    <div className="mt-1 flex flex-col items-center gap-6">
                        <Trans>Explore and follow accounts to see the feed</Trans>
                        <ClickableButton
                            onClick={() => {
                                router.push(resolveExploreUrl(ExploreType.TopProfiles));
                            }}
                            className="leading-12 h-12 min-w-[100px] rounded-2xl bg-main px-5 text-primaryBottom"
                        >
                            <Trans>Explore</Trans>
                        </ClickableButton>
                    </div>
                ) : (
                    <Trans>No activity yet</Trans>
                ),
                ...NoResultsFallbackProps,
            }}
            VirtualListProps={{
                listKey: `${ScrollListKey.Swap}:${listSubScope}:${isFollowing ? 'following' : 'profile'}`,
                computeItemKey: (index, item) => `${item.hash}-${index}`,
                itemContent: (index, item) =>
                    getSwapActivityItemContent(index, item, isTokenSurface ? propChainId : undefined, tokenAddress),
            }}
        />
    );
}
