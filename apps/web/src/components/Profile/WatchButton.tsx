'use client';

import { useEverSeen } from '@dimensiondev/hooks/useEverSeen';
import { UserAddIcon } from '@dimensiondev/icons/UserAddIcon';
import { UserCheckIcon } from '@dimensiondev/icons/UserCheckIcon';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';
import type { Address } from 'viem';

import { ToggleMuteWalletButton } from '#/components/Profile/MuteWalletButton.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { useIsFollowingWallet } from '#/hooks/useIsFollowingWallet.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsWalletMuted } from '#/hooks/useIsWalletMuted.js';
import { useToggleWatchWallet } from '#/hooks/useToggleWatchWallet.js';

enum State {
    Watch = 'Watch',
    Unwatch = 'Unwatch',
    Watching = 'Following',
}

interface WatchButtonProps extends Omit<ClickableButtonProps, 'children'> {
    address: Address;
    ens?: string;
    variant?: 'text' | 'icon';
    watchButtonClassName?: ClickableButtonProps['className'];
    watchingButtonClassName?: ClickableButtonProps['className'];
}

export const WatchButton = memo(function WatchButton({
    variant = 'text',
    address,
    ens,
    className,
    watchButtonClassName = '',
    watchingButtonClassName = '',
    ...rest
}: WatchButtonProps) {
    const isLogin = useIsLogin();
    const [seen, ref] = useEverSeen<HTMLButtonElement>();
    const [hovering, setHovering] = useState(false);
    const { data: isFollowing } = useIsFollowingWallet(address, seen);
    const identity = ens || formatAddress(address, 4, undefined, false);
    const mutation = useToggleWatchWallet({ handleOrEnsOrAddress: identity, address, following: !!isFollowing });

    const loading = mutation.isPending;
    const buttonText = {
        text: isFollowing ? (
            hovering && !loading ? (
                <Trans>Unfollow</Trans>
            ) : (
                <Trans>Following</Trans>
            )
        ) : (
            <Trans>Follow</Trans>
        ),
        icon: isFollowing ? <UserCheckIcon className="size-4" /> : <UserAddIcon className="size-4" />,
    }[variant];
    const variantClassName = {
        text: 'min-w-[100px] px-2',
        icon: 'w-8 max-w-8',
    }[variant];
    const buttonState = isFollowing ? (hovering && !loading ? State.Unwatch : State.Watching) : State.Watch;

    const { data: isMuted } = useIsWalletMuted(address);

    if (isMuted) return <ToggleMuteWalletButton isMuted={isMuted} address={address} className={className} />;

    // An icon alone does not say what it does: name the action for pointer and assistive tech alike.
    const actionLabel = isFollowing ? t`Unfollow` : t`Follow`;

    const button = (
        <ClickableButton
            aria-label={variant === 'icon' ? actionLabel : undefined}
            className={cn(
                'flex h-8 items-center justify-center rounded-lg text-medium font-semibold transition-all',
                variantClassName,
                {
                    [watchButtonClassName]: buttonState === State.Watch,
                    [watchingButtonClassName]: buttonState === State.Watching,
                    'bg-main text-primaryBottom hover:opacity-80': buttonState === State.Watch,
                    'border border-current text-lightMain': buttonState === State.Watching,
                    'border border-current border-opacity-50 bg-danger bg-opacity-20 text-danger':
                        buttonState === State.Unwatch,
                },
                className,
            )}
            {...rest}
            ref={ref}
            disabled={loading}
            onMouseEnter={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
            onClick={() => {
                if (!isLogin) {
                    openLoginModalWithGuard();
                    return;
                }
                mutation.mutate();
            }}
        >
            {buttonText}
        </ClickableButton>
    );

    if (variant !== 'icon') return button;

    return (
        <Tooltip placement="top" content={actionLabel}>
            {button}
        </Tooltip>
    );
});
