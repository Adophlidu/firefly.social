'use client';

import { AsideTitle } from '@dimensiondev/ui/AsideTitle';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { AsideTokensSkeleton } from '#/components/Token/AsideTokensSkeleton.js';
import { TokenTrendingListItem } from '#/components/TokenTrendingListItem.js';
import { Link } from '#/esm/Link.js';
import { getHiddenTokenKey } from '#/helpers/resolveTokenHoldersTarget.js';
import { useHiddenTokens } from '#/hooks/useHiddenTokens.js';
import { getTopTrendingCoins } from '#/providers/coingecko/getTopTrendingCoins.js';

export default memo(function AsideTrendingTokens() {
    const { hiddenKeys } = useHiddenTokens();
    const { data, isFetching } = useQuery({
        queryKey: ['side-trending-tokens'],
        queryFn: () => getTopTrendingCoins(),
        // Hidden tokens are dropped before slicing so the widget still shows 5 rows.
        select: (data) =>
            data.filter((x) => !(x.address && hiddenKeys.has(getHiddenTokenKey(x.chainId, x.address)))).slice(0, 5),
    });

    if (isFetching) return <AsideTokensSkeleton />;

    if (!data?.length) return null;

    return (
        <div className="flex flex-col gap-2">
            <AsideTitle
                caption={<Trans>Trending Token</Trans>}
                more={
                    <Link href="/explore/tokens/trending" className="text-medium text-highlight">
                        <Trans>More</Trans>
                    </Link>
                }
            />
            <div>
                {data.map((x) => (
                    <TokenTrendingListItem key={x.address} data={x} className="rounded-xl border-none p-3 px-2" />
                ))}
            </div>
        </div>
    );
});
