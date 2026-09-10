'use client';

import BlockIcon from '@dimensiondev/assets/block.svg';
import PendingIcon from '@dimensiondev/assets/pending.svg';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { useRef } from 'react';

interface TwitterBlockButtonProps extends Omit<ClickableButtonProps, 'children'> {
    isBlocked?: boolean;
    isPending?: boolean;
    variant?: 'text' | 'icon';
}

export function TwitterFollowButton({
    isBlocked,
    isPending,
    className,
    variant = 'text',
    ref,
    ...rest
}: TwitterBlockButtonProps) {
    const hoverRef = useRef<HTMLButtonElement>(null!);

    const variantClassName = {
        text: 'min-w-[112px]',
        icon: 'size-8 shrink-0 !border-transparent',
    }[variant];

    if (!isBlocked && !isPending) return null;

    const BlockLabel = variant === 'text' ? <Trans>Blocked</Trans> : <BlockIcon className="size-4 shrink-0" />;
    const PendingLabel = variant === 'text' ? <Trans>Pending</Trans> : <PendingIcon className="size-4 shrink-0" />;
    return (
        <ClickableButton
            ref={hoverRef}
            className={classNames(
                'text-medium flex h-8 items-center justify-center rounded-full border font-semibold transition-all hover:cursor-default',
                variantClassName,
                {
                    'border-danger bg-danger text-white': !!isBlocked,
                    'border-danger bg-danger': isBlocked === false && isPending === undefined,
                    'bg-primaryBottom text-main': !!isPending,
                },
                className,
            )}
            {...rest}
        >
            {isPending ? PendingLabel : isBlocked ? BlockLabel : null}
        </ClickableButton>
    );
}
