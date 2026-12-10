'use client';

import { Source } from '@dimensiondev/enums';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { memo, type ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import type { Ltp1CreatorIdentities } from '#/helpers/ltp1/contexts.js';
import { resolveTraderIdentity } from '#/helpers/resolveTraderIdentity.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { useWalletSocialIdentity } from '#/hooks/useWalletSocialIdentity.js';

interface TakeTraderRowProps {
    /** The trading wallet; `creatorIdentities.wallet.senderWallet` wins when present. */
    wallet: string;
    creatorIdentities?: Ltp1CreatorIdentities;
    /** Unix seconds of the trade. */
    time?: number;
    /** The platform mark after the time (Hyperliquid, Polymarket, the chain). */
    platformIcon: ReactNode;
    /** The right-hand action: `Trade` or `View Details`. */
    action?: ReactNode;
}

/** The quoted trade's header: trader avatar, name, short wallet, relative time and platform mark. */
export const TakeTraderRow = memo(function TakeTraderRow({
    wallet,
    creatorIdentities,
    time,
    platformIcon,
    action,
}: TakeTraderRowProps) {
    const address = creatorIdentities?.wallet.senderWallet ?? wallet;
    // The context's `identities.name` is written by the Take's author; only a name Firefly links to this address shows.
    const { data: identity } = useWalletSocialIdentity(address);
    const name = identity?.name;
    const { avatarUrl } = resolveTraderIdentity(address, null);
    const profileUrl = getProfileUrl({ source: Source.Wallet, profileId: address });

    return (
        <div className="flex h-7 items-center justify-between gap-2">
            <Link
                href={profileUrl}
                onClick={stopPropagation}
                className="flex min-w-0 items-center gap-2 text-medium leading-6"
            >
                <Avatar src={avatarUrl} alt={address} size={24} className="size-6 shrink-0 rounded-full" />
                {name ? <span className="min-w-0 truncate font-bold text-main">{name}</span> : null}
                {/* Next to a name the address gives way first; alone it is the only identity and keeps its width. */}
                <span
                    data-take-trader-address={name ? 'secondary' : 'primary'}
                    className={cn('truncate text-second', name ? 'min-w-0 shrink-[100]' : 'shrink-0')}
                >
                    {formatAddress(address, 4)}
                </span>
                <span className="flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap text-second">
                    {time ? (
                        <>
                            · <TimestampFormatter time={time * 1000} />
                            <span data-take-trader-platform="" className="contents">
                                · {platformIcon}
                            </span>
                        </>
                    ) : (
                        <span data-take-trader-platform="" className="contents">
                            {platformIcon}
                        </span>
                    )}
                </span>
            </Link>
            {action}
        </div>
    );
});

interface TakeTradeActionProps {
    onClick?: () => void;
    href?: string;
    loading?: boolean;
    children: ReactNode;
    testId?: string;
}

/** The warn-colored lightning `Trade` action of the activity cells, as a link or a button. */
export const TakeTradeAction = memo(function TakeTradeAction({
    onClick,
    href,
    loading,
    children,
    testId,
}: TakeTradeActionProps) {
    const content = (
        <>
            <LightningIcon variant="filled" color="#ffb100" width={20} height={20} />
            {children}
        </>
    );
    const className =
        'flex shrink-0 items-center gap-0.5 rounded-lg py-1 pl-1 pr-1.5 text-xs leading-[14px] text-warn hover:bg-commonWarn/10';

    if (href) {
        return (
            <Link href={href} onClick={stopPropagation} className={className} data-testid={testId}>
                {content}
            </Link>
        );
    }
    return (
        <ClickableButton
            className={className}
            loading={loading}
            data-testid={testId}
            onClick={(event) => {
                event.stopPropagation();
                onClick?.();
            }}
        >
            {content}
        </ClickableButton>
    );
});
