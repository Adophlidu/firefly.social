'use client';

import { VITALIK_ADDRESS } from '@dimensiondev/constants/static';
import { ActivitiesPlatform, ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { FeedSkeleton } from '@dimensiondev/ui/FeedSkeleton';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { Trans } from '@lingui/react/macro';

import { getProfileActivities } from '#/components/Activities/getActivities.js';
import { getActivitiesItemContent } from '#/components/Activities/getActivitiesItemContent.js';
import { ListInPage } from '#/components/ListInPage.js';
import { useWalletMixAddresses } from '#/components/Profile/useWalletMixAddresses.js';
import { STALE_TIMES } from '#/constants/query.js';
import { ActivitiesFilterNamespace, useActivitiesFilterStore } from '#/store/useActivitiesFilterStore.js';

const PROFILE_ACTIVITIES_SOURCE_TIMEOUT_MS = 20_000;

interface ProfileActivitiesProps {
    address: string;
}

export function ProfileActivities({ address }: ProfileActivitiesProps) {
    const { selectedPlatforms } = useActivitiesFilterStore(
        ActivitiesFilterNamespace.Profile,
        isSameEthereumAddress(address, VITALIK_ADDRESS) ? undefined : [ActivitiesPlatform.Limo],
    );
    const addresses = useWalletMixAddresses(address);

    const queryResult = useMultiInfiniteQueryPageable(
        ['activities', 'profile', address, selectedPlatforms],
        ([Source.Article, Source.DAOs] as const).map((source) => ({
            key: source,
            timeout: PROFILE_ACTIVITIES_SOURCE_TIMEOUT_MS,
            async queryFn({ pageParam }) {
                return getProfileActivities(source, addresses, selectedPlatforms, pageParam);
            },
        })),
        (data) => {
            return data.pages.flatMap((page) =>
                page.data.concat().sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)),
            );
        },
        {
            staleTime: STALE_TIMES.MINUTE_1,
        },
    );

    return (
        <ListInPage
            source={Source.Wallet}
            queryResult={queryResult}
            loadingFallback={<FeedSkeleton />}
            VirtualListProps={{
                listKey: `${ScrollListKey.Activities}:${address}`,
                computeItemKey: (index, item) => `${item.id}-${index}`,
                itemContent: (index, item) =>
                    getActivitiesItemContent(index, item, `${ScrollListKey.Activities}:${address}`),
            }}
            NoResultsFallbackProps={{
                message: <Trans>No activities yet</Trans>,
            }}
        />
    );
}
