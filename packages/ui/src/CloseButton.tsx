'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import type { IconProps } from '@dimensiondev/icons/createIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

export interface CloseButtonProps extends Omit<IconButtonProps, 'icon' | 'label' | 'iconProps'> {
    /** Overrides the default "Close" tooltip and accessible name. */
    label?: string;
    IconProps?: IconProps;
}

/** Defaults to `lg`, the size for modal title bars and page headers. */
export const CloseButton = memo(function CloseButton({ label, IconProps, size = 'lg', ...rest }: CloseButtonProps) {
    const { t } = useLingui();

    return (
        <IconButton
            icon={CloseIcon}
            label={label ?? t`Close`}
            iconProps={{ ...IconProps, className: cn('text-main', IconProps?.className) }}
            size={size}
            {...rest}
        />
    );
});
