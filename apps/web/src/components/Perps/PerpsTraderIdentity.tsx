'use client';

import { useEverSeen } from '@dimensiondev/hooks/useEverSeen';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { memo } from 'react';

import { ProfileSourceIcon } from '#/components/ProfileSourceIcon.js';
import { STALE_TIMES } from '#/constants/query.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { useWalletSocialIdentity } from '#/hooks/useWalletSocialIdentity.js';

// Rows just below the fold resolve before they scroll in, so names do not pop in under the cursor.
const LOOKAHEAD_MARGIN = '200px';

interface Props {
    address: string;
    /** Shown when Firefly links no profile to the address, e.g. the trader's Hyperliquid name. */
    fallbackName?: string;
    avatarSize?: number;
    nameClassName?: string;
}

/**
 * A trader in a list: avatar, the social profile Firefly links to the wallet (with its source mark)
 * or else the fallback name or short address. The lookup starts once the row is near the
 * viewport, and lookups made together share one request. The avatar slot is always drawn, so a
 * name resolving later does not move the row.
 */
export const PerpsTraderIdentity = memo(function PerpsTraderIdentity({
    address,
    fallbackName,
    avatarSize = 20,
    nameClassName,
}: Props) {
    const [seen, ref] = useEverSeen<HTMLSpanElement>({ rootMargin: LOOKAHEAD_MARGIN });
    // gcTime matches staleTime: rows of the tape and the virtualised lists unmount as they scroll
    // out, and an unobserved query would otherwise be dropped after five minutes and refetched.
    const { data: identity } = useWalletSocialIdentity(address, {
        enabled: seen,
        staleTime: STALE_TIMES.HOUR_1,
        gcTime: STALE_TIMES.HOUR_1,
    });
    const name = identity?.name || fallbackName || formatAddressEthereum(address, 4);
    const source = isSocialSource(identity?.source) ? identity.source : undefined;
    const sourceIconSize = Math.round(avatarSize / 2);

    return (
        <span ref={ref} className="flex min-w-0 items-center gap-1.5">
            <span className="relative shrink-0">
                <Avatar src={identity?.avatar} fallbackSeed={address.toLowerCase()} size={avatarSize} alt="" />
                {source ? (
                    <ProfileSourceIcon
                        source={source}
                        size={sourceIconSize}
                        className="absolute -bottom-0.5 -right-1 rounded-full"
                    />
                ) : null}
            </span>
            <span className={cn('min-w-0 truncate', nameClassName)}>{name}</span>
        </span>
    );
});
