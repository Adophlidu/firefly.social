'use client';

import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import type { IconProps } from '@dimensiondev/icons/createIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

export interface ClearButtonProps extends Omit<IconButtonProps, 'icon' | 'label' | 'iconProps'> {
    /** Overrides the default "Clear" tooltip and accessible name. */
    label?: string;
    IconProps?: IconProps;
}

export const ClearButton = memo(function ClearButton({ label, IconProps, ...rest }: ClearButtonProps) {
    const { t } = useLingui();

    return (
        <IconButton
            icon={CloseCircleIcon}
            label={label ?? t`Clear`}
            iconProps={{ ...IconProps, className: cn('text-main', IconProps?.className) }}
            {...rest}
        />
    );
});
