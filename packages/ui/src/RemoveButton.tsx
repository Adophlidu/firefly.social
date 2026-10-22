'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';

export type RemoveButtonProps = Omit<IconButtonProps, 'icon' | 'label' | 'shape' | 'iconProps'>;

/** The round remove badge on attachment thumbnails: a filled circle that stays readable over any image. */
export function RemoveButton({ size = 'sm', className, ...props }: RemoveButtonProps) {
    const { t } = useLingui();

    return (
        <IconButton
            {...props}
            icon={CloseIcon}
            label={t`Remove`}
            size={size}
            shape="circle"
            iconProps={{ className: 'text-white' }}
            className={cn('bg-gray-500 hover:bg-gray-600 active:bg-gray-600 md:group-hover:inline-flex', className)}
        />
    );
}
