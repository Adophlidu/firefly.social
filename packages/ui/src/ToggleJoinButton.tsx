'use client';

import FollowIcon from '@dimensiondev/assets/follow-bold.svg';
import FollowedIcon from '@dimensiondev/assets/followed.svg';
import { Source } from '@dimensiondev/enums';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';
import { useHover } from 'react-use';

export interface ToggleJoinButtonProps extends ClickableButtonProps {
    joined: boolean;
    pending?: boolean;
    variant?: 'text' | 'icon';
    /** Controls the join/joined/leave wording: Bsky = Add/Added/Remove, Lens = Join/Joined/Leave, everything else = Follow/Following/Unfollow. */
    source: Source;
}

function JoinLabel({ source, joined, hovered }: { source: Source; joined: boolean; hovered: boolean }) {
    if (joined) {
        if (hovered) {
            if (source === Source.Bsky) return <Trans>Remove</Trans>;
            if (source === Source.Lens) return <Trans>Leave</Trans>;
            return <Trans>Unfollow</Trans>;
        }
        if (source === Source.Bsky) return <Trans>Added</Trans>;
        if (source === Source.Lens) return <Trans>Joined</Trans>;
        return <Trans>Following</Trans>;
    }
    if (source === Source.Bsky) return <Trans>Add</Trans>;
    if (source === Source.Lens) return <Trans>Join</Trans>;
    return <Trans>Follow</Trans>;
}

export const ToggleJoinButton = memo<ToggleJoinButtonProps>(function ToggleJoinButton({
    joined,
    pending = false,
    variant = 'text',
    source,
    className,
    ...rest
}) {
    const [hoverable] = useHover((hovered) => {
        const label = pending ? (
            <Trans>Pending</Trans>
        ) : variant === 'icon' ? (
            joined ? (
                <FollowedIcon className="size-4 shrink-0" />
            ) : (
                <FollowIcon className="size-4 shrink-0" />
            )
        ) : (
            <JoinLabel source={source} joined={joined} hovered={hovered} />
        );

        return (
            <ClickableButton
                className={classNames('flex h-8 items-center justify-center', className, {
                    'bg-main text-primaryBottom w-8 rounded-full': variant === 'icon',
                    'text-medium rounded-lg px-5 font-bold': variant === 'text',
                    'bg-main text-primaryBottom hover:opacity-80': !joined,
                    'border-main text-main hover:border-danger hover:bg-danger/50 hover:text-danger border':
                        joined && variant === 'text' && !pending,
                })}
                onlyLoading
                {...rest}
                disabled={pending || rest.disabled}
            >
                {label}
            </ClickableButton>
        );
    });

    return hoverable;
});
