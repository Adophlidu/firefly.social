'use client';

import { PolymarketRankOrder, type PolymarketRankPeriod } from '@dimensiondev/enums';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { PredictionLeaderboardItem } from '#/components/Prediction/PredictionLeaderboardItem.js';
import { STALE_TIMES } from '#/constants/query.js';
import { usePolymarketAccount } from '#/hooks/prediction/usePolymarketAccount.js';
import { getUserRank } from '#/providers/prediction/polymarket/getUserRank.js';

interface PredictionLeaderboardMyRankProps {
    period: PolymarketRankPeriod;
    order: PolymarketRankOrder;
}

/** The signed-in trader's own row above the list. Renders nothing without a Polymarket account or a rank. */
export const PredictionLeaderboardMyRank = memo<PredictionLeaderboardMyRankProps>(function PredictionLeaderboardMyRank({
    period,
    order,
}) {
    const { data: account } = usePolymarketAccount();
    const address = account?.proxyAddress;

    const { data, isPlaceholderData } = useQuery({
        queryKey: ['polymarket-user-rank', address, period],
        queryFn: () => getUserRank(address!, period),
        enabled: !!address,
        staleTime: STALE_TIMES.MINUTE_1,
        retry: false,
        // Keeps the row in place while another period loads, but never across accounts.
        placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === address ? previous : undefined),
    });

    const rank = order === PolymarketRankOrder.Volume ? data?.volumeRank : data?.pnlRank;
    if (!address || !data || !rank) return null;

    return (
        // From md up it sticks right below the filter bar (60px page header + 53px filters).
        <div className="z-10 border-b border-line bg-primaryBottom md:sticky md:top-[113px]">
            <div className={cn('transition-opacity', { 'opacity-50': isPlaceholderData })}>
                <PredictionLeaderboardItem
                    item={{
                        owner: address,
                        wallet: address,
                        proxy: address,
                        polymarketUserName: data.userName,
                        polymarketAvatarUrl: data.avatarUrl,
                        pnl: data.pnl,
                        volume: data.volume,
                    }}
                    rank={rank}
                    order={order}
                    caption={<Trans>Your rank</Trans>}
                />
            </div>
        </div>
    );
});
