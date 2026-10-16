'use client';

import { DocumentIcon } from '@dimensiondev/icons/DocumentIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans, useLingui } from '@lingui/react/macro';
import { type HTMLProps, memo } from 'react';

export interface DraftButtonProps extends Omit<IconButtonProps, 'children'> {
    IconProps?: HTMLProps<SVGElement>;
}

export const DraftButton = memo(function DraftButton({ size = 24, tooltip, IconProps, ...rest }: DraftButtonProps) {
    const { t } = useLingui();

    return (
        <IconButton size={size} tooltip={tooltip ?? <Trans>Draft</Trans>} aria-label={t`Draft`} {...rest}>
            <DocumentIcon
                {...IconProps}
                className={classNames(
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
