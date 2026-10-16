'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans, useLingui } from '@lingui/react/macro';
import { type HTMLProps, memo } from 'react';

export interface BackButtonProps extends Omit<IconButtonProps, 'children'> {
    IconProps?: HTMLProps<SVGElement>;
}

export const BackButton = memo(function BackButton({ size = 24, tooltip, IconProps, ...rest }: BackButtonProps) {
    const { t } = useLingui();

    return (
        <IconButton size={size} tooltip={tooltip ?? <Trans>Back</Trans>} aria-label={t`Back`} {...rest}>
            <ArrowLeftIcon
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
