'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';

export interface RemoveButtonProps extends Omit<IconButtonProps, 'tooltip' | 'children' | 'aria-label'> {
    size?: number;
}

export function RemoveButton({ size = 24, className, ...props }: RemoveButtonProps) {
    const { t } = useLingui();

    return (
        <IconButton
            {...props}
            size={size}
            tooltip={<Trans>Remove</Trans>}
            aria-label={t`Remove`}
            className={cn(
                'inline-flex items-center justify-center !rounded-full bg-gray-500 hover:!bg-gray-500 md:group-hover:inline-flex',
                className,
            )}
        >
            <CloseIcon width={size} height={size} className="text-white" />
        </IconButton>
    );
}
