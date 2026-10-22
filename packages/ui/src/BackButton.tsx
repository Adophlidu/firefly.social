'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import type { IconProps } from '@dimensiondev/icons/createIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

export interface BackButtonProps extends Omit<IconButtonProps, 'icon' | 'label' | 'iconProps'> {
    /** Overrides the default "Back" tooltip and accessible name. */
    label?: string;
    IconProps?: IconProps;
}

/** Defaults to `lg`, the size for modal title bars and page headers. */
export const BackButton = memo(function BackButton({ label, IconProps, size = 'lg', ...rest }: BackButtonProps) {
    const { t } = useLingui();

    return (
        <IconButton
            icon={ArrowLeftIcon}
            label={label ?? t`Back`}
            iconProps={{ ...IconProps, className: cn('text-main', IconProps?.className) }}
            size={size}
            {...rest}
        />
    );
});
