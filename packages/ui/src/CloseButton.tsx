'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { type HTMLProps, memo } from 'react';

export interface CloseButtonProps extends Omit<IconButtonProps, 'children'> {
    IconProps?: HTMLProps<SVGElement>;
}

export const CloseButton = memo(function CloseButton({ size = 24, tooltip, IconProps, ...rest }: CloseButtonProps) {
    const { t } = useLingui();

    return (
        <IconButton size={size} tooltip={tooltip ?? <Trans>Close</Trans>} aria-label={t`Close`} {...rest}>
            <CloseIcon
                {...IconProps}
                className={cn(
                    'text-main',
                    {
                        'cursor-pointer': !rest.disabled,
                    },
                    IconProps?.className,
                )}
                width={size}
                height={size}
            />
        </IconButton>
    );
});
