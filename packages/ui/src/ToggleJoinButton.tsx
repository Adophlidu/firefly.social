'use client';

import FollowIcon from '@dimensiondev/assets/follow-bold.svg';
import FollowedIcon from '@dimensiondev/assets/followed.svg';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils';
import { memo, type ReactNode } from 'react';
import { useHover } from 'react-use';

export interface ToggleJoinButtonProps extends ClickableButtonProps {
    joined: boolean;
    pending?: boolean;
    variant?: 'text' | 'icon';
    joinLabel: ReactNode;
    joinedLabel: ReactNode;
    leaveLabel: ReactNode;
    pendingLabel: ReactNode;
}

export const ToggleJoinButton = memo<ToggleJoinButtonProps>(function ToggleJoinButton({
    joined,
    pending = false,
    variant = 'text',
    joinLabel,
    leaveLabel,
    joinedLabel,
    pendingLabel,
    className,
    ...rest
}) {
    const [hoverable] = useHover((hovered) => {
        const label = pending ? (
            pendingLabel
        ) : variant === 'icon' ? (
            joined ? (
                <FollowedIcon className="size-4 shrink-0" />
            ) : (
                <FollowIcon className="size-4 shrink-0" />
            )
        ) : joined ? (
            hovered ? (
                leaveLabel
            ) : (
                joinedLabel
            )
        ) : (
            joinLabel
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
