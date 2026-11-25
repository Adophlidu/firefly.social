import { ScrollListKey, Source } from '@dimensiondev/enums';
import type { WalletProfile } from '@dimensiondev/types/firefly';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { ListInPage } from '#/components/ListInPage.js';
import { WalletItem } from '#/components/WalletItem.js';
import { getBlockedWallets } from '#/providers/firefly/endpoint/getBlockedWallets.js';

const getMutedWalletItem = (index: number, profile: WalletProfile, listKey: string) => {
    return <WalletItem profile={profile} key={`${listKey}-${index}`} />;
};

export function MutedWallets() {
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['wallets', 'muted-list'],
        staleTime: 0,
        queryFn: async ({ pageParam }) => {
            const indicator = pageParam ? createIndicator(undefined, pageParam) : undefined;
            return getBlockedWallets(indicator);
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        select: (data) => data.pages.flatMap((x) => x.data),
    });

    return (
        <ListInPage
            source={Source.Wallet}
            key={Source.Wallet}
            queryResult={queryResult}
            NoResultsFallbackProps={{ message: <Trans>No muted wallets</Trans> }}
            className="no-scrollbar"
            VirtualListProps={{
                useWindowScroll: false,
                listKey: `${ScrollListKey.Profile}:muted`,
                computeItemKey: (index, profile) => `${profile.address}-${index}`,
                itemContent: (index, profile) => getMutedWalletItem(index, profile, `${ScrollListKey.Profile}:muted`),
            }}
        />
    );
}
