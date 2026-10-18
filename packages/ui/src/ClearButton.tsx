'use client';

import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { type HTMLProps, memo } from 'react';

export interface ClearButtonProps extends Omit<IconButtonProps, 'children'> {
    IconProps?: HTMLProps<SVGElement>;
}

export const ClearButton = memo(function ClearButton({ size = 24, tooltip, IconProps, ...rest }: ClearButtonProps) {
    const { t } = useLingui();

    return (
        <IconButton size={size} tooltip={tooltip ?? <Trans>Clear</Trans>} aria-label={t`Clear`} {...rest}>
            <CloseCircleIcon
                variant="filled"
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
