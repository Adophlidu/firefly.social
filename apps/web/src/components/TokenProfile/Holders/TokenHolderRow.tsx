'use client';

import { Source, WalletProfileCategory } from '@dimensiondev/enums';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { ProfileSourceIcon } from '#/components/ProfileSourceIcon.js';
import { Link } from '#/esm/Link.js';
import { formatHolderPercentage, formatHolderValue } from '#/helpers/formatHolderMetrics.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { resolveFollowingBadge, resolveHolderDisplay } from '#/helpers/resolveHolderDisplay.js';
import type { TokenHolderItem } from '#/providers/types/TokenHolder.js';

interface TokenHolderRowProps {
    item: TokenHolderItem;
}

const FOLLOWING_SOURCE = {
    x: Source.Twitter,
    farcaster: Source.Farcaster,
    lens: Source.Lens,
} as const;

export const TokenHolderRow = memo<TokenHolderRowProps>(function TokenHolderRow({ item }) {
    const { primaryName, hasName, avatar, source } = resolveHolderDisplay(item);
    const followingBadge = resolveFollowingBadge(item.followingSources?.[0]);
    const profileUrl = getProfileUrl(
        { source: Source.Wallet, profileId: item.address },
        WalletProfileCategory.Transactions,
    );

    return (
        <Link href={profileUrl} className="-mx-2 flex flex-col rounded-xl px-2 py-3 transition-colors hover:bg-bg">
            <div className="flex items-center gap-3">
                <span className="w-[25px] shrink-0 text-[13px] font-medium leading-[17px] text-lightMain">
                    #{item.rank}
                </span>
                <div className="flex min-w-0 flex-1 items-center gap-2">
                    <Avatar
                        alt={item.address}
                        className="size-10 shrink-0 rounded-full"
                        src={avatar ?? getStampAvatarByProfileId(Source.Wallet, item.address)}
                        size={40}
                    />
                    <div className="min-w-0">
                        <div className="flex items-center gap-1">
                            <span className="truncate text-base font-semibold leading-6 text-lightMain">
                                {primaryName}
                            </span>
                            {source ? <ProfileSourceIcon className="shrink-0" source={source} size={20} /> : null}
                        </div>
                        {hasName || followingBadge ? (
                            <div className="flex min-w-0 items-center gap-1 text-sm leading-[18px] text-second">
                                {hasName ? <span className="truncate">{formatAddress(item.address, 4)}</span> : null}
                                {followingBadge ? (
                                    <span className="flex shrink-0 items-center gap-1 whitespace-nowrap">
                                        {hasName ? '|' : null}
                                        <Trans>Following on</Trans>
                                        <ProfileSourceIcon
                                            className="shrink-0"
                                            source={FOLLOWING_SOURCE[followingBadge]}
                                            size={16}
                                        />
                                    </span>
                                ) : null}
                            </div>
                        ) : null}
                    </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-sm font-semibold leading-[14px] text-lightMain">
                        {formatHolderValue(item.value)}
                    </span>
                    <span className="text-xs font-medium leading-[12px] text-second">
                        {formatHolderPercentage(item.percentage)}
                    </span>
                </div>
            </div>
        </Link>
    );
});
