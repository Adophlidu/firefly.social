'use client';

import MedalBronzeIcon from '@dimensiondev/assets/medal-bronze.svg';
import MedalGoldIcon from '@dimensiondev/assets/medal-gold.svg';
import MedalSilverIcon from '@dimensiondev/assets/medal-silver.svg';
import { PolymarketRankOrder, PredictionPlatform, Source } from '@dimensiondev/enums';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { humanize } from '@dimensiondev/utils/nFormatter';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { memo } from 'react';

import { Link } from '#/esm/Link.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import type { PolymarketRankItem } from '#/providers/firefly/prediction/getPolymarketRank.js';

interface PredictionLeaderboardItemProps {
    item: PolymarketRankItem;
    rank: number;
    /** The sort metric; on mobile it is the one value shown at full size. */
    order: PolymarketRankOrder;
}

function getMedalIcon(rank: number) {
    if (rank === 1) {
        return <MedalGoldIcon className="size-4" />;
    }
    if (rank === 2) {
        return <MedalSilverIcon className="size-4" />;
    }
    if (rank === 3) {
        return <MedalBronzeIcon className="size-4" />;
    }
    return null;
}

export const PredictionLeaderboardItem = memo<PredictionLeaderboardItemProps>(function PredictionLeaderboardItem({
    item,
    rank,
    order,
}) {
    const address = item.proxy || item.wallet;
    const avatarUrl =
        item.polymarketAvatarUrl ||
        item.displayInfo?.avatarUrl ||
        getStampAvatarByProfileId(Source.Wallet, address, 36);
    const displayName =
        item.displayInfo?.fireflyName ||
        item.polymarketUserName ||
        item.displayInfo?.ensHandle ||
        formatAddressEthereum(address, 4);
    const medal = getMedalIcon(rank);

    const pnlNumber = Number(item.pnl);
    const pnlFormatted = humanize(Math.trunc(Math.abs(pnlNumber)));
    const pnlSign = pnlNumber >= 0 ? '+' : '-';
    const pnlValue = `${pnlSign}$${pnlFormatted}`;

    const volumeNumber = Number(item.volume);
    const volumeFormatted = humanize(Math.trunc(Math.abs(volumeNumber)));
    const volumeValue = `$${volumeFormatted}`;

    const profileLink = RouteResolver.betsProfile(address, {
        platform: PredictionPlatform.Polymarket,
    });

    return (
        <Link
            href={profileLink}
            className="-mx-2 flex items-center gap-2 rounded-lg px-2 py-3 transition-colors hover:bg-bg"
            data-disable-progress
        >
            <div className="flex w-[30px] shrink-0 items-center justify-center">
                <span className="text-base font-bold leading-5 text-lightMain">{rank}</span>
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-2">
                <div className="relative shrink-0">
                    <Avatar size={36} src={avatarUrl} alt={displayName} className="rounded-full" />
                    {medal ? <div className="absolute -bottom-1 right-0">{medal}</div> : null}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="max-w-[170px] truncate text-small font-semibold leading-5 text-lightMain">
                        {displayName}
                    </span>
                    {displayName ? (
                        <span className="text-xs leading-[14px] text-second">{formatAddressEthereum(address, 4)}</span>
                    ) : null}
                </div>
            </div>
            {/* Phones have no room for the metric columns: the sort metric at full size, volume
                (or PnL when sorting by volume) below it. */}
            <div className="flex shrink-0 flex-col items-end md:hidden">
                <span className="whitespace-nowrap text-small font-medium leading-5 text-lightMain">
                    {order === PolymarketRankOrder.Volume ? volumeValue : pnlValue}
                </span>
                <span className="whitespace-nowrap text-caption leading-4 text-second">
                    {order === PolymarketRankOrder.Volume ? pnlValue : volumeValue}
                </span>
            </div>
            <div className="hidden items-center gap-2 md:flex">
                <div className="flex w-[120px] shrink-0 flex-col items-end justify-center">
                    <span className="whitespace-nowrap text-small font-medium leading-5 text-lightMain">
                        {pnlValue}
                    </span>
                </div>
                <div className="flex w-[100px] shrink-0 flex-col items-end justify-center">
                    <span className="whitespace-nowrap text-caption font-medium leading-5 text-second">
                        {volumeValue}
                    </span>
                </div>
            </div>
        </Link>
    );
});
