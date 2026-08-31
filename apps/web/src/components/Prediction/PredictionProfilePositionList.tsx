'use client';

import ArrowLineDownIcon from '@dimensiondev/assets/arrow-line-down.svg';
import { EMPTY_LIST } from '@dimensiondev/constants';
import { PredictionPlatform, ScrollListKey, Source } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils/classNames';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { memo, type ReactNode, useMemo, useState } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { getPredictionPositionList } from '#/components/Prediction/getPredictionPositionList.js';
import {
    getProfilePositionsQueryKey,
    getProfilePositionsQueryPrefix,
} from '#/components/Prediction/positionOperationSync.js';
import { PredictionPositionItem } from '#/components/Prediction/PredictionPositionItem.js';
import { usePolymarketPositionOperationSubscriber } from '#/components/Prediction/usePolymarketPositionOperationSubscriber.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import type { PolymarketShareIdentity } from '#/helpers/polymarketShareImage.js';
import { useAllProxyWallets } from '#/hooks/prediction/useAllProxyWallets.js';
import { usePredictionProfileData } from '#/hooks/prediction/usePredictionProfileData.js';
import { useLocale } from '#/hooks/useLocale.js';
import type { PredictionPositionDataForUI, PredictionProfileDataForUI } from '#/types/prediction.js';

const CONFIRMING_POSITION_REFETCH_MS = 15_000;

interface Props {
    predictionProfile: PredictionProfileDataForUI;
    platform: PredictionPlatform;
    address: string;
    proxyAddress: string;
}
interface Options {
    predictionProfile: PredictionProfileDataForUI;
    fireflyAccountId?: string;
    platform: PredictionPlatform;
    index: number;
    positionData: PredictionPositionDataForUI;
    showAction: boolean;
    shareIdentity?: PolymarketShareIdentity | null;
}

const getPositionItem = ({
    platform,
    index,
    positionData,
    showAction,
    predictionProfile,
    fireflyAccountId,
    shareIdentity,
}: Options) => {
    return (
        <div key={`${positionData.Id}-${index}`} className="pb-4">
            <PredictionPositionItem
                key={positionData.Id}
                platform={platform}
                positionData={positionData}
                showAction={showAction}
                shareIdentity={shareIdentity}
                targetProfileInfo={{
                    address: predictionProfile.wallet,
                    proxyAddress: predictionProfile.proxy,
                    polymarketName: predictionProfile.platform_name,
                    opinionName: predictionProfile.platform_name,
                    isFireflyUser: !!fireflyAccountId,
                    fireflyAccountId,
                }}
            />
        </div>
    );
};

function PositionEmptyState({ message }: { message: ReactNode }) {
    return (
        <div className="flex h-40 items-center justify-center rounded-xl bg-primaryBottom p-4">
            <div className="max-w-[303px] text-center text-base font-semibold text-second">{message}</div>
        </div>
    );
}

export const PredictionProfilePositionList = memo<Props>(function PredictionProfilePositionList({
    predictionProfile,
    platform,
    address,
    proxyAddress,
}) {
    const locale = useLocale();
    const { data: allProxyWallets = EMPTY_LIST } = useAllProxyWallets();
    const isMyAddress = useMemo(
        () => allProxyWallets.some((x) => isSameEthereumAddress(x, address)),
        [address, allProxyWallets],
    );
    const [showClosed, setShowClosed] = useState(false);

    // Wallet-iframe sells update the active list optimistically; the closed list gets a one-shot refetch.
    // No proxy gate: proxy-less profiles still list positions and keep the legacy refetch behavior.
    usePolymarketPositionOperationSubscriber({
        enabled: platform === PredictionPlatform.Polymarket,
        proxyAddress,
        targets: [{ queryKey: getProfilePositionsQueryKey(address, 'current', platform), shape: 'infinite' }],
        fallbackRefetchKeyPrefix: getProfilePositionsQueryPrefix(address),
        secondaryRefetchKeys: [getProfilePositionsQueryKey(address, 'closed', platform)],
    });

    // FW-7696 AC-14 — share with the same identity the profile header (PredictionProfileOverview)
    // shows. Reusing usePredictionProfileData with the same `address` dedupes the request via React
    // Query, so this adds no extra fetch.
    const {
        socialProfile,
        name: profileName,
        avatar: profileAvatar,
    } = usePredictionProfileData({
        platform,
        address,
        fallbackInfo: { name: predictionProfile.platform_name, avatar: predictionProfile.platform_avatar },
    });
    const fireflyAccountId = socialProfile?.fireflyAccountId;
    const shareIdentity = useMemo<PolymarketShareIdentity | null>(
        () =>
            profileName
                ? {
                      displayName: profileName,
                      avatarUrl: profileAvatar || getStampAvatarByProfileId(Source.Wallet, predictionProfile.wallet),
                  }
                : null,
        [profileName, profileAvatar, predictionProfile.wallet],
    );

    const fetchAddress = proxyAddress || address;

    // Active (current) positions query
    const activeQueryResult = useSuspenseInfiniteQuery({
        queryKey: getProfilePositionsQueryKey(address, 'current', platform),
        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            try {
                return await getPredictionPositionList(platform, {
                    address: fetchAddress,
                    isProxyAddress: !!proxyAddress,
                    includeClaimable: platform === PredictionPlatform.Polymarket,
                    indicator,
                    positionType: 'current',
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

    // Closed positions query
    const closedQueryResult = useSuspenseInfiniteQuery({
        queryKey: getProfilePositionsQueryKey(address, 'closed', platform),
        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            try {
                return await getPredictionPositionList(platform, {
                    address: fetchAddress,
                    isProxyAddress: !!proxyAddress,
                    indicator,
                    positionType: 'closed',
                    sortBy: 'TIMESTAMP',
                    sortDirection: 'DESC',
                    locale,
                });
            } catch {
                return createPageable([], indicator);
            }
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        // Poll until every closed settlement (realizedPnl) is computed, then stop.
        // `query.state.data` is the raw pre-`select` InfiniteData.
        refetchInterval: (query) =>
            (query.state.data?.pages ?? []).some((page) => (page?.data ?? []).some((p) => p.isConfirming === true))
                ? CONFIRMING_POSITION_REFETCH_MS
                : false,
        select: (data) => data.pages.flatMap((x) => x.data),
    });

    const activePositions = activeQueryResult.data || EMPTY_LIST;
    const closedPositions = closedQueryResult.data?.length ? closedQueryResult.data : EMPTY_LIST;
    const hasAnyPositions = activePositions.length > 0 || closedPositions.length > 0;

    return (
        <div className="p-4">
            <div className="space-y-4">
                {activePositions.length ? (
                    <ListInPage
                        source={Source.Prediction}
                        key={Source.Prediction}
                        queryResult={{ ...activeQueryResult, data: activePositions }}
                        noResultsFallbackRequired={false}
                        VirtualListProps={{
                            useWindowScroll: true,
                            listKey: `${ScrollListKey.Prediction}:positions`,
                            computeItemKey: (index, positionData) => `${positionData.Id}-${index}`,
                            itemContent: (index, positionData) =>
                                getPositionItem({
                                    index,
                                    positionData,
                                    showAction: isMyAddress,
                                    platform,
                                    predictionProfile,
                                    fireflyAccountId,
                                    shareIdentity,
                                }),
                            context: {
                                isScrollable: false,
                            },
                        }}
                    />
                ) : (
                    <PositionEmptyState
                        message={
                            hasAnyPositions ? (
                                <Trans>No active positions found in this wallet</Trans>
                            ) : (
                                <Trans>No any positions found in this wallet</Trans>
                            )
                        }
                    />
                )}

                {hasAnyPositions ? (
                    <div className="space-y-4">
                        <button
                            type="button"
                            className="mx-auto flex h-9 items-center justify-center gap-2 rounded-[20px] bg-lightBg px-6 py-2"
                            onClick={() => setShowClosed((prev) => !prev)}
                        >
                            <span className="text-sm font-semibold text-main">
                                <Trans>View closed positions</Trans>
                            </span>
                            <ArrowLineDownIcon
                                width={14}
                                height={14}
                                className={classNames(
                                    'text-main transition-transform',
                                    showClosed ? 'rotate-180' : null,
                                )}
                            />
                        </button>

                        {showClosed ? (
                            closedPositions.length ? (
                                <div className="w-full">
                                    {closedPositions.map((positionData, index) =>
                                        getPositionItem({
                                            index,
                                            positionData,
                                            showAction: false,
                                            platform,
                                            predictionProfile,
                                            fireflyAccountId,
                                            shareIdentity,
                                        }),
                                    )}
                                </div>
                            ) : (
                                <PositionEmptyState message={<Trans>No closed positions found in this wallet</Trans>} />
                            )
                        ) : null}
                    </div>
                ) : null}
            </div>
        </div>
    );
});
