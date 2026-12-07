'use client';

import MedalBronzeIcon from '@dimensiondev/assets/medal-bronze.svg';
import MedalGoldIcon from '@dimensiondev/assets/medal-gold.svg';
import MedalSilverIcon from '@dimensiondev/assets/medal-silver.svg';
import { PolymarketRankOrder, PredictionPlatform, Source } from '@dimensiondev/enums';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { cn } from '@dimensiondev/utils/cn';
import { humanize, nFormatter } from '@dimensiondev/utils/nFormatter';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { Link } from '#/esm/Link.js';
import { formatCompactUsd } from '#/helpers/formatCompactUsd.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { resolvePolymarketTraderName } from '#/helpers/resolvePolymarketTraderName.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import type { PolymarketRankItem } from '#/providers/firefly/prediction/getPolymarketRank.js';

interface PredictionLeaderboardItemProps {
    item: PolymarketRankItem;
    rank: number;
    /** The sort metric; it is the one value shown at full size. */
    order: PolymarketRankOrder;
    /** Second line under the name, instead of the address. */
    caption?: ReactNode;
}

const PRIMARY_METRIC_CLASS_NAME = 'text-small font-medium leading-5';
const SECONDARY_METRIC_CLASS_NAME = 'text-caption leading-4';

function resolvePnlClassName(pnl: number) {
    if (pnl > 0) return 'text-success';
    if (pnl < 0) return 'text-danger';
    return 'text-second';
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
    caption,
}) {
    const address = item.proxy || item.wallet || item.owner;
    const avatarUrl =
        item.polymarketAvatarUrl ||
        item.displayInfo?.avatarUrl ||
        getStampAvatarByProfileId(Source.Wallet, address, 36);
    const formattedAddress = formatAddressEthereum(address, 4);
    const traderName = resolvePolymarketTraderName(item);
    const displayName = traderName ?? formattedAddress;
    // An unnamed trader's address is already the first line.
    const secondLine = caption ?? (traderName ? formattedAddress : null);
    const medal = getMedalIcon(rank);

    const pnl = formatCompactUsd(item.pnl, { signed: true });
    const volume = formatCompactUsd(item.volume);
    const pnlClassName = resolvePnlClassName(Number(item.pnl ?? 0));
    const isVolumeOrder = order === PolymarketRankOrder.Volume;

    const profileLink = RouteResolver.betsProfile(address, {
        platform: PredictionPlatform.Polymarket,
    });

    return (
        <Link
            href={profileLink}
            className="flex items-center gap-2 px-3 py-3 transition-colors hover:bg-bg"
            data-disable-progress
        >
            <div className="flex w-[30px] shrink-0 items-center justify-center">
                {rank < 1000 ? (
                    <span className="text-base font-bold tabular-nums leading-5 text-lightMain">{rank}</span>
                ) : (
                    <span className="text-xs font-bold tabular-nums leading-5 text-lightMain" title={humanize(rank)}>
                        {nFormatter(rank, rank < 100_000 ? 1 : 0)}
                    </span>
                )}
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-2">
                <div className="relative shrink-0">
                    <Avatar size={36} src={avatarUrl} fallbackSeed={address} alt="" />
                    {medal ? <div className="absolute -bottom-1 right-0">{medal}</div> : null}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-small font-semibold leading-5 text-lightMain">{displayName}</span>
                    {secondLine ? (
                        <span className="truncate text-xs leading-[14px] text-second">{secondLine}</span>
                    ) : null}
                </div>
            </div>
            {/* Phones have no room for the metric columns: the sort metric at full size, the other one
                labelled below it. */}
            <div className="flex shrink-0 flex-col items-end whitespace-nowrap tabular-nums md:hidden">
                {isVolumeOrder ? (
                    <>
                        <span className={cn(PRIMARY_METRIC_CLASS_NAME, 'text-lightMain')}>{volume.display}</span>
                        <span className={cn(SECONDARY_METRIC_CLASS_NAME, 'text-second')}>
                            <Trans>
                                PnL <span className={pnlClassName}>{pnl.display}</span>
                            </Trans>
                        </span>
                    </>
                ) : (
                    <>
                        <span className={cn(PRIMARY_METRIC_CLASS_NAME, pnlClassName)}>{pnl.display}</span>
                        <span className={cn(SECONDARY_METRIC_CLASS_NAME, 'text-second')}>
                            <Trans>Vol {volume.display}</Trans>
                        </span>
                    </>
                )}
            </div>
            <div className="hidden items-center gap-2 whitespace-nowrap text-right tabular-nums md:flex">
                <span
                    className={cn(
                        'w-[120px] shrink-0',
                        isVolumeOrder ? SECONDARY_METRIC_CLASS_NAME : PRIMARY_METRIC_CLASS_NAME,
                        pnlClassName,
                    )}
                    title={pnl.exact}
                >
                    {pnl.display}
                </span>
                <span
                    className={cn(
                        'w-[100px] shrink-0',
                        isVolumeOrder ? PRIMARY_METRIC_CLASS_NAME : SECONDARY_METRIC_CLASS_NAME,
                        isVolumeOrder ? 'text-lightMain' : 'text-second',
                    )}
                    title={volume.exact}
                >
                    {volume.display}
                </span>
            </div>
        </Link>
    );
});
