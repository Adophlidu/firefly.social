'use client';

import BlockIcon from '@dimensiondev/assets/block.svg';
import PendingIcon from '@dimensiondev/assets/pending.svg';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils';
import type { ReactNode } from 'react';
import { useRef } from 'react';

interface TwitterBlockButtonProps extends Omit<ClickableButtonProps, 'children'> {
    isBlocked?: boolean;
    isPending?: boolean;
    variant?: 'text' | 'icon';
    blockedLabel: ReactNode;
    pendingLabel: ReactNode;
}

export function TwitterFollowButton({
    isBlocked,
    isPending,
    className,
    variant = 'text',
    blockedLabel,
    pendingLabel,
    ref,
    ...rest
}: TwitterBlockButtonProps) {
    const hoverRef = useRef<HTMLButtonElement>(null!);

    const variantClassName = {
        text: 'min-w-[112px]',
        icon: 'size-8 shrink-0 !border-transparent',
    }[variant];

    if (!isBlocked && !isPending) return null;

    const BlockLabel = variant === 'text' ? blockedLabel : <BlockIcon className="size-4 shrink-0" />;
    const PendingLabel = variant === 'text' ? pendingLabel : <PendingIcon className="size-4 shrink-0" />;
    return (
        <ClickableButton
            ref={hoverRef}
            className={classNames(
                'text-medium flex h-8 items-center justify-center rounded-full border font-semibold transition-all hover:cursor-default',
                className,
                variantClassName,
                {
                    'border-danger bg-danger text-white': !!isBlocked,
                    'border-danger bg-danger': isBlocked === false && isPending === undefined,
                    'bg-primaryBottom text-main': !!isPending,
                },
            )}
            {...rest}
        >
            {isPending ? PendingLabel : isBlocked ? BlockLabel : null}
        </ClickableButton>
    );
}
